import { getByString } from "./utils";

// The text of a build link, before lz-string. Slots are separated by ":" and the
// fields of a slot by "-". Shared links have to keep working, so fields never move
// or change their meaning, new ones go to the end of a slot.
// 0 means not set. Since a minus is the separator, "~" is used for these:
// - "~5" is -5
// - "~0" is a typed 0, where it counts as 0 (expertise and weapon core 1)
// - "~" as the core of a gear piece is no core, 0 is Skill Tier
const MINUS = "~";
const TYPED_ZERO = "~0";
const NO_CORE = "~";

// Number of fields in all links made so far
const FIELD_COUNTS = {
	gear: [10, 14, 16],
	weapon: [10, 11],
	skill: [7, 8],
};

// Where a typed 0 counts as 0, everywhere else it counts as the max
const ZERO_COUNTS = [
	"core 1.StatValue",
	"expertise.StatValue",
	"expertise.StatValueExpertise",
];

// getByString also returns 0 when there is no value
const isTypedZero = (object, path) => {
	const [stat, value] = path.split(".");
	return ZERO_COUNTS.includes(path) && object?.[stat]?.[value] === 0;
};

const toField = (object, path) => {
	if (isTypedZero(object, path)) {
		return TYPED_ZERO;
	}
	const value = getByString(object, path);
	// undefined is an emptied box
	return value === undefined ? "0" : ("" + value).replaceAll("-", MINUS);
};

const toFields = (object, paths) => paths.map((path) => toField(object, path));

function wearableToIds(wearable) {
	const fields = toFields(wearable, [
		"id",
		"attributeOne.index",
		"attributeTwo.index",
		"core.index",
		"mod.index",
		"talent.index",
		"core.StatValue",
		"attributeOne.StatValue",
		"attributeTwo.StatValue",
		"mod.StatValue",
		"coreTwo.index",
		"coreThree.index",
		"coreTwo.StatValue",
		"coreThree.StatValue",
		"modTwo.index",
		"modTwo.StatValueModTwo",
	]);
	if (wearable?.id && !wearable.core) {
		fields[3] = NO_CORE;
	}
	// Only when there is something to save, all other links stay as they were
	const three = wearable?.attributeThree;
	if (three && (wearable.filters.attributeThree === "A" || three.StatValue)) {
		fields.push(
			...toFields(wearable, ["attributeThree.index", "attributeThree.StatValue"])
		);
	}
	return fields.join("-");
}

function weaponToIds(weapon) {
	return toFields(weapon, [
		"id",
		"attribute 1.index",
		"talent.index",
		"optic.index",
		"under barrel.index",
		"magazine.index",
		"muzzle.index",
		"attribute 1.StatValue",
		"core 1.StatValue",
		"core 2.StatValue",
		"expertise.StatValue",
	]).join("-");
}

function skillToIds(skill) {
	return toFields(skill, [
		"skillID",
		"modOne.Skill Mod ID",
		"modTwo.Skill Mod ID",
		"modThree.Skill Mod ID",
		"modOne.StatValueModOne",
		"modTwo.StatValueModTwo",
		"modThree.StatValueModThree",
		"expertise.StatValueExpertise",
	]).join("-");
}

const specializationToIds = (specialization) => toField(specialization, "id");

/**
 * Splits a slot of a link into its fields
 * @param {string} slot
 * @param {"gear"|"weapon"|"skill"} type
 */
function splitSlot(slot, type) {
	// Links used to have negative values with a plain minus, like "2--5-0".
	// Links from 2020 have empty fields that look the same, the number of fields
	// shows which one it is
	const repaired = slot.replaceAll("--", "-" + MINUS).split("-");
	return slot.includes("--") && FIELD_COUNTS[type].includes(repaired.length)
		? repaired
		: slot.split("-");
}

/** The typed value in a field, undefined when nothing was typed */
function fieldToValue(field) {
	if (field === TYPED_ZERO) {
		return 0;
	}
	return parseFloat((field || "").replaceAll(MINUS, "-")) || undefined;
}

export {
	wearableToIds,
	weaponToIds,
	skillToIds,
	specializationToIds,
	splitSlot,
	fieldToValue,
};
