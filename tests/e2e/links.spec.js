import { expect, test } from "@playwright/test";
import { compressToEncodedURIComponent } from "lz-string";
import { openApp, pickGear, requireData, waitForStableUrl } from "./helpers";

test.beforeEach(() => requireData());

const emptyBuild = [
	...Array(6).fill("0-0-0-0-0-0-0-0-0-0-0-0-0-0-0-0"),
	...Array(3).fill("0-0-0-0-0-0-0-0-0-0-0"),
	"0",
	...Array(2).fill("0-0-0-0-0-0-0-0"),
];

// Link of a build with only the given slots, by their place in the link
const linkWith = (slots) =>
	compressToEncodedURIComponent(Object.assign([...emptyBuild], slots).join(":"));

// The link is written a moment after the last change
async function reopen(page) {
	await waitForStableUrl(page);
	const link = page.url();
	await page.goto("about:blank");
	await page.goto(link);
	await page.getByText("Gearset/Brand bonus").waitFor();
	await waitForStableUrl(page);
	expect(page.url()).toBe(link);
}

test("Ammo Dump keeps attribute three", async ({ page }) => {
	await openApp(page);
	const { tile, values } = await pickGear(page, "holster", "Ammo Dump");
	await tile.locator(".attribute-three .vs__dropdown-toggle").click();
	await tile
		.locator(".attribute-three .vs__dropdown-option", { hasText: "Skill Haste" })
		.click();
	await tile.locator(".attribute-three input.stat-value").fill("7");
	await reopen(page);
	await expect(tile.locator(".attribute-three")).toContainText("Skill Haste");
	await expect(tile.locator(".attribute-three input.stat-value")).toHaveValue("7");
	// core, attribute three and Ammo Capacity, attribute two is still open
	await expect(values).toHaveCount(3);
});

test("Claws Out keeps the typed value of attribute three", async ({ page }) => {
	await openApp(page);
	const { tile } = await pickGear(page, "holster", "Claws Out");
	await tile.locator(".attribute-three input.stat-value").fill("6");
	await reopen(page);
	await expect(tile.locator(".attribute-three")).toContainText("Pistol Damage");
	await expect(tile.locator(".attribute-three input.stat-value")).toHaveValue("6");
	await expect(tile.locator(".attribute-one input.stat-value")).toHaveValue("");
});

test("improvised gear without a core stays without a core", async ({ page }) => {
	await openApp(page);
	const { tile, values } = await pickGear(page, "mask", "Improvised Mask");
	await reopen(page);
	await expect(tile).toContainText("Improvised Mask");
	await expect(values).toHaveCount(0);
	// and Skill Tier is still Skill Tier
	await tile.locator(".core-attribute .vs__dropdown-toggle").click();
	await tile
		.locator(".core-attribute .vs__dropdown-option", { hasText: "Skill Tier" })
		.click();
	await reopen(page);
	await expect(tile.locator(".core-attribute")).toContainText("Skill Tier");
});

test("expertise shows 30 until it is set, and keeps a typed 0", async ({ page }) => {
	await openApp(page, linkWith({ 6: "9-2-31-0-0-0-0-0-0-0-0", 10: "14-0-0-0-0-0-0-0" }));
	const weapon = page.locator(".tile.primary input.stat-value");
	const skill = page.locator(".tile.skills input.stat-value");
	for (const expertise of [weapon.first(), skill.first()]) {
		await expect(expertise).toHaveValue("");
		await expect(expertise).toHaveAttribute("placeholder", "30");
	}
	await weapon.first().fill("0");
	await weapon.nth(1).fill("0");
	await skill.first().fill("0");
	await reopen(page);
	await expect(weapon.first()).toHaveValue("0");
	await expect(weapon.nth(1)).toHaveValue("0");
	await expect(skill.first()).toHaveValue("0");
});

test("an emptied box is not set", async ({ page }) => {
	const link = linkWith({ 6: "9-2-31-0-0-0-0-0-0-0-0", 10: "14-0-0-0-0-0-0-0" });
	await openApp(page, link);
	const unset = await page.locator("#app").innerText();
	const boxes = [
		page.locator(".tile.primary input.stat-value").first(),
		page.locator(".tile.primary input.stat-value").nth(1),
		page.locator(".tile.skills input.stat-value").first(),
	];
	for (const box of boxes) await box.fill("5");
	await waitForStableUrl(page);
	expect(page.url()).not.toContain(link);
	expect(await page.locator("#app").innerText()).not.toBe(unset);
	for (const box of boxes) await box.fill("");
	await waitForStableUrl(page);
	for (const box of boxes) await expect(box).toHaveValue("");
	expect(page.url()).toContain(link);
	expect(await page.locator("#app").innerText()).toBe(unset);
});

test("negative values are kept", async ({ page }) => {
	await openApp(page);
	const { values } = await pickGear(page, "backpack", "Memento");
	// with the keyboard, the box is not a number after the minus
	await values.nth(0).fill("12");
	await values.nth(0).press("ControlOrMeta+a");
	await values.nth(0).pressSequentially("-5");
	await values.nth(1).fill("90000");
	await values.nth(2).fill("0.5");
	await reopen(page);
	await expect(values.nth(0)).toHaveValue("-5");
	await expect(values.nth(1)).toHaveValue("90000");
	await expect(values.nth(2)).toHaveValue("0.5");
});

test("an old link with a negative value is repaired", async ({ page }) => {
	await openApp(page, linkWith({ 1: "46-0-0-1-0-113--5-0-0-0-2-0-90000-0.5-0-0" }));
	const values = page.locator(".tile.backpack input.stat-value");
	await expect(values.nth(0)).toHaveValue("-5");
	await expect(values.nth(1)).toHaveValue("90000");
	await expect(values.nth(2)).toHaveValue("0.5");
});

test("very negative values do not stop the stats", async ({ page }) => {
	const errors = await openApp(page, linkWith({ 6: "9-2-31-0-0-0-0-0-~300-0-0" }));
	const app = page.locator("#app");
	await expect(app).toContainText("AK-M");
	await expect(page.locator(".ttk-ui")).toContainText("AK-M");
	await expect(page.locator(".ttk-ui")).not.toContainText("NaN");
	const value = page.locator(".tile.primary input.stat-value").nth(1);
	await value.fill("15");
	await expect(page.locator(".ttk-ui")).toContainText("s /");
	expect(errors).toEqual([]);
});
