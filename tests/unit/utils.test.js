import { describe, expect, it } from "vitest";
import {
	csvToArrayWithKeys,
	getByString,
	groupArrayOfObjectsByKey,
} from "../../src/utils/utils";

describe("csvToArrayWithKeys", () => {
	it("maps rows to objects and numbers them from 1", () => {
		const result = csvToArrayWithKeys(["a", "b"], [["1", "x"], ["2", "y"]]);
		expect(result).toEqual([
			{ a: "1", b: "x", index: 1 },
			{ a: "2", b: "y", index: 2 },
		]);
	});
});

describe("getByString", () => {
	const item = { core: { index: 3, StatValue: 15 }, "attribute 1": { index: 2 } };

	it("reads nested paths", () => {
		expect(getByString(item, "core.index")).toBe(3);
		expect(getByString(item, "core.StatValue")).toBe(15);
	});

	it("reads paths with spaces", () => {
		expect(getByString(item, "attribute 1.index")).toBe(2);
	});

	it("returns 0 for anything missing, which build links rely on", () => {
		expect(getByString(item, "mod.index")).toBe(0);
		expect(getByString(undefined, "id")).toBe(0);
	});
});

describe("groupArrayOfObjectsByKey", () => {
	it("groups items by a key", () => {
		const result = groupArrayOfObjectsByKey(
			[
				{ type: "a", n: 1 },
				{ type: "b", n: 2 },
				{ type: "a", n: 3 },
			],
			"type"
		);
		expect(result.a.map((x) => x.n)).toEqual([1, 3]);
		expect(result.b.map((x) => x.n)).toEqual([2]);
	});
});
