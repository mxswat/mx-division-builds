import { expect, test } from "@playwright/test";
import { openApp, openModal, requireData } from "./helpers";

test.beforeEach(() => requireData());

test("home page loads without errors", async ({ page }) => {
	const errors = await openApp(page);
	expect(errors).toEqual([]);
	await expect(page).toHaveScreenshot("home.png", { fullPage: true });
});

const modals = [
	{ name: "weapon selection modal", open: "CHOOSE YOUR WEAPON", screenshot: "weapon-modal.png" },
	{ name: "gear selection modal", open: "CHOOSE YOUR GEAR", screenshot: "gear-modal.png" },
	{ name: "skill selection modal", open: "CHOOSE YOUR SKILL", screenshot: "skill-modal.png" },
	{ name: "patch notes modal", open: "Patch Notes", screenshot: "patch-notes.png" },
];

for (const modal of modals) {
	test(modal.name, async ({ page }) => {
		const errors = await openApp(page);
		await openModal(page, modal.open);
		expect(errors).toEqual([]);
		await expect(page).toHaveScreenshot(modal.screenshot);
	});
}
