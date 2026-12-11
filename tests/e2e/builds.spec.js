import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { openApp, requireData } from "./helpers";

// Shared build links to check, kept locally in test/builds.json (gitignored):
// [{ "name": "short-name", "link": "<the part after #/ in a shared link>" }]
const buildsFile = path.resolve("test/builds.json");
const builds = fs.existsSync(buildsFile)
	? JSON.parse(fs.readFileSync(buildsFile, "utf8"))
	: [];

test.beforeEach(() => requireData());

for (const build of builds) {
	test(`build link: ${build.name}`, async ({ page }) => {
		const errors = await openApp(page, build.link);
		expect(errors).toEqual([]);
		// the link the app ends up with after decoding. Old links get padded with
		// fields added later, so record it instead of expecting it unchanged.
		const link = new URL(page.url()).hash.replace(/^#\//, "");
		expect(link).toMatchSnapshot(`${build.name}.link.txt`);
		// every number in the app (stats, DPS, TTK) as text, then the look
		const text = await page.locator("#app").innerText();
		expect(text).toMatchSnapshot(`${build.name}.txt`);
		await expect(page).toHaveScreenshot(`${build.name}.png`, { fullPage: true });
	});
}
