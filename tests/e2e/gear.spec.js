import { expect, test } from "@playwright/test";
import { openApp, pickGear, requireData } from "./helpers";

test.beforeEach(() => requireData());

test("named gear gets its own attributes", async ({ page }) => {
	await openApp(page);
	const { values: turmoil } = await pickGear(page, "kneepads", "Turmoil");
	// core, critical hit chance and critical hit damage
	await expect(turmoil).toHaveCount(3);
	const { values: thrive } = await pickGear(page, "gloves", "Thrive");
	// health, 18935 on normal gear
	await expect(thrive.nth(1)).toHaveAttribute("placeholder", "50");
	// and the free attribute does not offer health a second time
	await page.locator(".tile.gloves .attribute-one .vs__dropdown-toggle").click();
	const options = page.locator(".tile.gloves .attribute-one .vs__dropdown-option");
	await expect(options.filter({ hasText: "Hazard Protection" })).toHaveCount(1);
	await expect(options.filter({ hasText: "Health" })).toHaveCount(0);
});
