import fs from "node:fs";
import { expect, test } from "@playwright/test";
import { openApp, requireData } from "./helpers";

test.beforeEach(() => requireData());

const HOUR = 60 * 60 * 1000;
// all tables in dataImporter.js
const TABLES = 20;
const levels = JSON.stringify({ "Weapon Damage": 10 });

const setVersion = (page, response) =>
	page.route("**/DB.Version*", (route) =>
		response === "offline" ? route.abort() : route.fulfill(response)
	);

// The server has a new item from now on
const changeData = (page) =>
	page.route("**/KNEEPADS.csv", (route) =>
		route.fulfill({
			body: fs.readFileSync("test/data/KNEEPADS.csv", "utf8").replace("Turmoil", "New Turmoil"),
			contentType: "text/csv",
		})
	);

// First visit with version 1.0 and saved settings, then the data changes
async function visitBefore(page, hoursAgo) {
	await setVersion(page, { body: "1.0" });
	await openApp(page);
	await page.evaluate(
		([levels, date]) => {
			localStorage.setItem("SHD-LEVELS-V2", levels);
			localStorage.setItem("iOS-Safari-OK", "ok");
			localStorage.setItem("localDBdate", date);
		},
		[levels, Date.now() - hoursAgo * HOUR]
	);
	await changeData(page);
}

async function visitAgain(page) {
	let downloads = 0;
	const count = (request) => request.url().includes("test-data.invalid") && downloads++;
	page.on("request", count);
	await page.reload();
	await page.getByText("Gearset/Brand bonus").waitFor();
	page.off("request", count);
	const saved = await page.evaluate(() => ({ ...localStorage }));
	// the settings stay in every case
	expect(saved["SHD-LEVELS-V2"]).toBe(levels);
	expect(saved["iOS-Safari-OK"]).toBe("ok");
	await expect(page.getByText("Custom Levels Set")).toBeVisible();
	return {
		downloads,
		version: saved.localDBversion,
		hasNewData: saved.Kneepads.includes("New Turmoil"),
	};
}

test("a new version gets new data and keeps the settings", async ({ page }) => {
	await visitBefore(page, 1);
	await setVersion(page, { body: "1.1" });
	expect(await visitAgain(page)).toEqual({ downloads: TABLES, version: "1.1", hasNewData: true });
	expect(await visitAgain(page)).toEqual({ downloads: 0, version: "1.1", hasNewData: true });
});

test("the same version uses the saved data for a day", async ({ page }) => {
	await visitBefore(page, 23);
	expect(await visitAgain(page)).toEqual({ downloads: 0, version: "1.0", hasNewData: false });
});

test("the same version gets new data after a day", async ({ page }) => {
	await visitBefore(page, 25);
	expect(await visitAgain(page)).toEqual({ downloads: TABLES, version: "1.0", hasNewData: true });
	expect(await visitAgain(page)).toEqual({ downloads: 0, version: "1.0", hasNewData: true });
});

const badVersions = {
	"not found": { status: 404, body: "1.1" },
	"an html page": { body: "<!DOCTYPE html><html></html>", contentType: "text/html" },
	"not reachable": "offline",
};

for (const [name, response] of Object.entries(badVersions)) {
	test(`starts with the saved data when DB.Version is ${name}`, async ({ page }) => {
		await visitBefore(page, 25);
		await setVersion(page, response);
		expect(await visitAgain(page)).toEqual({ downloads: 0, version: "1.0", hasNewData: false });
	});
}

const badTables = {
	fails: { status: 500 },
	"is an html page": { body: "<!DOCTYPE html>\n<html>\n</html>", contentType: "text/html" },
	"is empty": { body: "", contentType: "text/csv" },
};

for (const [name, response] of Object.entries(badTables)) {
	test(`keeps the old data when one table ${name}`, async ({ page }) => {
		await visitBefore(page, 1);
		await setVersion(page, { body: "1.1" });
		const fail = (route) => route.fulfill(response);
		await page.route("**/MASK.csv", fail);
		expect(await visitAgain(page)).toEqual({ downloads: TABLES, version: "1.0", hasNewData: false });
		await page.unroute("**/MASK.csv", fail);
		expect(await visitAgain(page)).toEqual({ downloads: TABLES, version: "1.1", hasNewData: true });
	});
}

test("starts with the saved data when a table does not answer", async ({ page }) => {
	await visitBefore(page, 25);
	await page.route("**/MASK.csv", () => {});
	expect(await visitAgain(page)).toEqual({ downloads: TABLES, version: "1.0", hasNewData: false });
});

test("the first visit works without DB.Version, the next one uses the saved data", async ({ page }) => {
	await visitBefore(page, 1);
	await page.evaluate(() => {
		localStorage.removeItem("localDBversion");
	});
	await setVersion(page, "offline");
	expect(await visitAgain(page)).toEqual({ downloads: TABLES, version: "", hasNewData: true });
	expect(await visitAgain(page)).toEqual({ downloads: 0, version: "", hasNewData: true });
	await setVersion(page, { body: "1.1" });
	expect(await visitAgain(page)).toEqual({ downloads: TABLES, version: "1.1", hasNewData: true });
});

test("the first visit shows a message when the data fails", async ({ page }) => {
	await page.route("https://www.googletagmanager.com/**", (route) => route.abort());
	await page.route("http://test-data.invalid/**", (route) => route.fulfill({ status: 500 }));
	await page.goto("./");
	await expect(page.getByText("Try again later in one hour")).toBeVisible();
});
