// Builds the app and puts it on the gh-pages branch as a normal commit.
//   pnpm gh-pages-deploy          build and show what would change, pushes nothing
//   pnpm gh-pages-deploy --push   the same, then push to GitHub
const execa = require("execa");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = path.join(__dirname, "..");
const dist = path.join(root, "dist");
const tree = path.join(os.tmpdir(), `gh-pages-${process.pid}`);
const push = process.argv.includes("--push");

// files with a hash in the name: js/ and css/ from vue cli, assets/ from vite
const oldBuildFile = /^((js|css)\/[^/]+\.[0-9a-f]{8}\.(js|css)|assets\/[^/]+-[\w-]{8}\.\w+)(\.map)?$/;

// ctrl+c stops before the next command, so the cleanup below still runs
let interrupted = false;
process.on("SIGINT", () => (interrupted = true));

async function run(command, args, options) {
	if (interrupted) {
		throw new Error("Interrupted.");
	}
	return execa(command, args, { cwd: root, stdio: "inherit", ...options });
}

async function read(args, cwd = root) {
	return (await run("git", args, { cwd, stdio: "pipe" })).stdout;
}

function list(title, files) {
	console.log(`\n${title}`);
	console.log(files.map((file) => `  ${file}`).join("\n") || "  none");
}

async function deploy() {
	if (await read(["status", "--porcelain"])) {
		throw new Error("There are uncommitted changes, commit or stash them first.");
	}
	if (!fs.existsSync(path.join(root, ".env.production.local"))) {
		throw new Error("No .env.production.local, the built app would have no data.");
	}
	const hash = await read(["rev-parse", "--short", "HEAD"]);
	await run("git", ["fetch", "origin", "master", "gh-pages"]);
	const behind = await read(["rev-list", "--count", "HEAD..origin/master"]);

	await run("pnpm", ["build-prod"]);
	await run("git", ["worktree", "add", "--quiet", "--detach", tree, "origin/gh-pages"]);
	// the vendor data on gh-pages is updated by its own workflow, a deploy never touches it
	const vendors = path.join(dist, "vendors");
	const hasVendors = fs.existsSync(path.join(tree, "vendors"));
	fs.cpSync(dist, tree, { recursive: true, filter: (file) => !hasVendors || file !== vendors });
	await run("git", ["add", "--all"], { cwd: tree });

	const built = new Set(fs.readdirSync(dist, { recursive: true }));
	const notBuilt = (await read(["ls-files", "-z"], tree))
		.split("\0")
		.filter((file) => file && !built.has(file));
	const old = notBuilt.filter((file) => oldBuildFile.test(file));
	if (old.length) {
		await run("git", ["rm", "--quiet", "--", ...old], { cwd: tree });
	}
	list("Old build files, deleted from gh-pages:", old);
	list(
		"Only on gh-pages, not in the build (kept, delete by hand if not needed):",
		notBuilt.filter((file) => !old.includes(file))
	);
	console.log(
		hasVendors
			? "\nvendors/ on gh-pages is left as it is."
			: "\nvendors/ was missing on gh-pages, copied from the build."
	);

	if (!(await read(["status", "--porcelain"], tree))) {
		console.log("\nNothing to deploy, gh-pages is up to date.");
		return;
	}
	await run("git", ["commit", "--quiet", "-m", `deploy ${hash}`], { cwd: tree });
	console.log(`\nChanges on gh-pages (deploy ${hash}):`);
	await run("git", ["--no-pager", "diff", "--stat", "HEAD~1", "HEAD"], { cwd: tree });
	if (behind !== "0") {
		console.log(`\nWarning: ${behind} commits behind origin/master.`);
	}
	if (!push) {
		console.log("\nNothing was pushed. Run pnpm gh-pages-deploy --push to deploy.");
		return;
	}
	await run("git", ["push", "origin", "HEAD:gh-pages"], { cwd: tree });
	console.log("\nDeployed.");
}

deploy()
	.catch((e) => {
		console.error(`\nNot deployed: ${e.shortMessage || e.message}`);
		process.exitCode = 1;
	})
	.then(() => {
		if (fs.existsSync(tree)) {
			execa.sync("git", ["worktree", "remove", "--force", tree], { cwd: root, stdio: "inherit", reject: false });
		}
	});
