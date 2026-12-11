import { defineConfig } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

// Tests use a local snapshot of the game data in test/data (gitignored, never committed).
const dataDir = path.resolve("test/data");
const port = 4321;

const env = {
	BASE_URL: "/mx-division-builds/",
	VUE_APP_TITLE: "test",
	VUE_APP_DB_VERSION: "test",
};
if (fs.existsSync(dataDir)) {
	for (const file of fs.readdirSync(dataDir)) {
		if (file.endsWith(".csv")) {
			const name = file.replace(/\.csv$/, "");
			env[`VUE_APP_DATA_URL_${name}`] = `http://test-data.invalid/${file}`;
		}
	}
}

export default defineConfig({
	testDir: "tests/e2e",
	snapshotPathTemplate: "test/snapshots/{testFilePath}/{arg}{ext}",
	outputDir: "test/results",
	workers: 1,
	reporter: "list",
	use: {
		baseURL: `http://localhost:${port}/mx-division-builds/`,
		viewport: { width: 1400, height: 900 },
	},
	expect: {
		toHaveScreenshot: { animations: "disabled", caret: "hide" },
	},
	projects: [{ name: "chromium", use: { browserName: "chromium" } }],
	webServer: {
		command: `vite --mode test --port ${port} --strictPort`,
		url: `http://localhost:${port}/mx-division-builds/`,
		env,
	},
});
