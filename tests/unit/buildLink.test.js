import { describe, expect, it } from "vitest";
import {
	compressToEncodedURIComponent,
	decompressFromEncodedURIComponent,
} from "lz-string";
import {
	wearableToIds,
	weaponToIds,
	skillToIds,
	specializationToIds,
	splitSlot,
	fieldToValue,
} from "../../src/utils/buildLink";

// A build string in the same shape urlEncorder.js writes into shared links.
const buildString =
	"1-2-3-0-4-5-6-0-7-8-0-0-0-0-0-0:0-0-0-0-0-0-0-0-0-0-0-0-0-0-0-0:12-3-1-2-4-0-15-9-0-0-0:3";
const encoded = "IwWgTCDMIAwgLCArCAbLEB2EAODcD8AuQ0-csyo4CaUCROYFATgqMiA";

describe("build link encoding", () => {
	it("produces the same link text as before", () => {
		expect(compressToEncodedURIComponent(buildString)).toBe(encoded);
	});

	it("decodes an existing link back to the same build string", () => {
		expect(decompressFromEncodedURIComponent(encoded)).toBe(buildString);
	});
});

const gear = () => ({
	id: 46,
	core: { index: 1, StatValue: 7 },
	coreTwo: { index: 2, StatValue: 90000 },
	coreThree: { index: 0, StatValue: 0.5 },
	attributeOne: { index: 3, StatValue: 4.5 },
	attributeTwo: { index: 5 },
	mod: { index: 8, StatValue: 2 },
	modTwo: { index: 9, StatValueModTwo: 3 },
	talent: { index: 113 },
	filters: {},
});

const weapon = () => ({
	id: 9,
	"attribute 1": { index: 2, StatValue: 6.5 },
	talent: { index: 31 },
	optic: { index: 10 },
	"under barrel": { index: 24 },
	magazine: { index: 40 },
	muzzle: { index: 81 },
	"core 1": { StatValue: 10.5 },
	"core 2": { StatValue: 14 },
	expertise: { StatValue: 15 },
});

const skill = () => ({
	skillID: "14",
	modOne: { "Skill Mod ID": "19", StatValueModOne: 5 },
	modTwo: { "Skill Mod ID": "23" },
	modThree: { "Skill Mod ID": "26", StatValueModThree: 7 },
	expertise: { StatValueExpertise: 20 },
});

describe("slots that stay the same as in the first links", () => {
	it("empty slots", () => {
		expect(wearableToIds(undefined)).toBe("0-0-0-0-0-0-0-0-0-0-0-0-0-0-0-0");
		expect(weaponToIds(undefined)).toBe("0-0-0-0-0-0-0-0-0-0-0");
		expect(skillToIds(undefined)).toBe("0-0-0-0-0-0-0-0");
		expect(specializationToIds(null)).toBe("0");
	});

	it("filled slots", () => {
		expect(wearableToIds(gear())).toBe(
			"46-3-5-1-8-113-7-4.5-0-2-2-0-90000-0.5-9-3"
		);
		expect(weaponToIds(weapon())).toBe("9-2-31-10-24-40-81-6.5-10.5-14-15");
		expect(skillToIds(skill())).toBe("14-19-23-26-5-0-7-20");
		expect(specializationToIds({ id: 6 })).toBe("6");
	});

	it("expertise that was never set", () => {
		expect(weaponToIds({ ...weapon(), expertise: { max: 30 } })).toMatch(/-14-0$/);
		expect(skillToIds({ ...skill(), expertise: { max: 30 } })).toMatch(/-7-0$/);
	});

	it("an item that is not in the data", () => {
		expect(weaponToIds({ id: null })).toBe("null-0-0-0-0-0-0-0-0-0-0");
	});

	it("an emptied box", () => {
		const item = gear();
		item.core.StatValue = undefined;
		expect(splitSlot(wearableToIds(item), "gear")[6]).toBe("0");
	});

	it("a fixed attribute three without a typed value", () => {
		const item = { ...gear(), attributeThree: { index: 35 } };
		item.filters = { attributeThree: "Pistol Damage" };
		expect(wearableToIds(item)).toBe(wearableToIds(gear()));
	});
});

describe("values that need their own mark", () => {
	it("typed 0 for expertise and weapon core 1", () => {
		const gun = weapon();
		gun.expertise.StatValue = 0;
		gun["core 1"].StatValue = 0;
		expect(weaponToIds(gun)).toBe("9-2-31-10-24-40-81-6.5-~0-14-~0");
		const turret = skill();
		turret.expertise.StatValueExpertise = 0;
		expect(skillToIds(turret)).toBe("14-19-23-26-5-0-7-~0");
	});

	it("no core is not the same as Skill Tier", () => {
		const item = gear();
		item.core = { index: 0 };
		expect(splitSlot(wearableToIds(item), "gear")[3]).toBe("0");
		item.core = undefined;
		expect(splitSlot(wearableToIds(item), "gear")[3]).toBe("~");
	});

	it("attribute three goes to the end", () => {
		const item = { ...gear(), attributeThree: { index: 2, StatValue: 5 } };
		item.filters = { attributeThree: "A" };
		expect(wearableToIds(item)).toBe(wearableToIds(gear()) + "-2-5");
	});

	it("negative and very small values do not add fields", () => {
		const item = gear();
		item.core.StatValue = -5;
		item.mod.StatValue = 1e-7;
		const fields = splitSlot(wearableToIds(item), "gear");
		expect(fields).toHaveLength(16);
		expect(fieldToValue(fields[6])).toBe(-5);
		expect(fieldToValue(fields[9])).toBe(1e-7);
	});
});

describe("reading the fields of a link", () => {
	it("values", () => {
		expect(fieldToValue("12.5")).toBe(12.5);
		expect(fieldToValue("~0")).toBe(0);
		for (const unset of ["0", "00", "", "undefined", "NaN", "~", undefined]) {
			expect(fieldToValue(unset)).toBeUndefined();
		}
	});

	it("repairs old links with a negative value", () => {
		expect(splitSlot("46-0-0-1-2-113--5-0-0-0-2-0-90000-0.5-0-0", "gear")).toEqual(
			"46-0-0-1-2-113-~5-0-0-0-2-0-90000-0.5-0-0".split("-")
		);
		expect(splitSlot("9-2-31-0-0-0-0-0--3-4--10", "weapon")).toEqual(
			"9-2-31-0-0-0-0-0-~3-4-~10".split("-")
		);
		expect(splitSlot("14-19-23-26--1-0-0-0", "skill")).toEqual(
			"14-19-23-26-~1-0-0-0".split("-")
		);
	});

	it("keeps the empty fields of links from 2020", () => {
		for (const slot of ["7-2-3-1-2-0--4.5--", "7-2-3-1-2-0-12---9"]) {
			expect(splitSlot(slot, "gear")).toEqual(slot.split("-"));
		}
		const slot = "9-2-31-10-24-40-81--10.5-";
		expect(splitSlot(slot, "weapon")).toEqual(slot.split("-"));
	});
});
