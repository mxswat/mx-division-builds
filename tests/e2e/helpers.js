import fs from "node:fs";
import path from "node:path";
import { test } from "@playwright/test";

const dataDir = path.resolve("test/data");
const vendorDir = path.join(dataDir, "vendors");
const fontDir = path.resolve("test/fonts");

export const hasData =
	fs.existsSync(dataDir) && fs.readdirSync(dataDir).some((f) => f.endsWith(".csv"));

export function requireData() {
	test.skip(!hasData, "No data snapshot in test/data");
}

// the blocked tracker shows up as a failed load in the console, that one is expected
const isBlockedTracker = (msg) =>
	msg.text().includes("googletagmanager") || msg.location().url.includes("googletagmanager");

/**
 * Serves the data snapshot and a local copy of the font, keeps vendor data fixed
 * and blocks outside trackers, then opens the app and waits for the data to load.
 * Returns the page errors and console errors seen so far, the list keeps filling.
 */
export async function openApp(page, hash = "") {
	if (!fs.existsSync(vendorDir)) {
		throw new Error("No vendor snapshot: copy public/vendors/*.json into test/data/vendors");
	}
	if (!fs.existsSync(path.join(fontDir, "titillium.css"))) {
		throw new Error("No font copy: save the Google Fonts css as test/fonts/titillium.css with its woff2 files");
	}
	const errors = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (msg) => {
		if (msg.type() === "error" && !isBlockedTracker(msg)) errors.push(msg.text());
	});

	await page.route("http://test-data.invalid/**", (route) => {
		const file = path.join(dataDir, path.basename(new URL(route.request().url()).pathname));
		return route.fulfill({ path: file, contentType: "text/csv" });
	});
	await page.route("**/vendors/*.json*", (route) => {
		const name = path.basename(new URL(route.request().url()).pathname);
		return route.fulfill({ path: path.join(vendorDir, name), contentType: "application/json" });
	});
	// the chart places its axis titles by font size, so the font must not depend on the network
	await page.route("https://fonts.googleapis.com/**", (route) =>
		route.fulfill({ path: path.join(fontDir, "titillium.css"), contentType: "text/css" })
	);
	await page.route("https://fonts.gstatic.com/**", (route) => {
		const name = path.basename(new URL(route.request().url()).pathname);
		return route.fulfill({
			path: path.join(fontDir, name),
			contentType: "font/woff2",
			headers: { "access-control-allow-origin": "*" },
		});
	});
	await page.route("https://www.googletagmanager.com/**", (route) => route.abort());

	await page.goto(hash ? `./#/${hash}` : "./");
	await page.getByText("Gearset/Brand bonus").waitFor();
	await page.evaluate(() => document.fonts.ready.then(() => true));
	if (hash) await waitForStableUrl(page);
	return errors;
}

// slot init after decoding a link runs on timers and rewrites the link, wait until it settles
export async function waitForStableUrl(page, stableMs = 1000, timeout = 10000) {
	const step = 250;
	let last = page.url();
	let stableFor = 0;
	for (let waited = 0; waited < timeout; waited += step) {
		await page.waitForTimeout(step);
		const now = page.url();
		stableFor = now === last ? stableFor + step : 0;
		last = now;
		if (stableFor >= stableMs) return;
	}
	throw new Error(`URL did not settle within ${timeout}ms`);
}

/** Clicks the text that opens a modal and waits for it to be open. */
export async function openModal(page, text) {
	await page.getByText(text).first().click();
	await page.locator(".v--modal-box").waitFor();
	// let the open animation finish
	await page.waitForTimeout(300);
}

/** Picks an item in an empty gear slot, returns the slot and the inputs for its values. */
export async function pickGear(page, slot, name) {
	const tile = page.locator(`.tile.${slot}`);
	await tile.getByText("CHOOSE YOUR GEAR").click();
	await page.locator(".v--modal-box input.search").fill(name);
	await page.locator(".v--modal-box .name", { hasText: name }).click();
	return { tile, values: tile.locator("input.stat-value") };
}
