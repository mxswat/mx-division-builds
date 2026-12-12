import Papa from "papaparse";
import {
	csvToArrayWithKeys,
	getAppRootPath,
	groupArrayOfObjectsByKey,
} from "./utils";
let IsEverythingLoadedPromiseResolve, IsEverythingLoadedPromiseReject;

const IsEverythingLoadedPromise = new Promise(function(resolve, reject) {
	IsEverythingLoadedPromiseResolve = resolve;
	IsEverythingLoadedPromiseReject = reject;
});

const VERSION_KEY = "localDBversion";
const DATE_KEY = "localDBdate";
const ONE_DAY = 24 * 60 * 60 * 1000;

// Gives up waiting for a server that does not answer
function withTimeout(promise) {
	return Promise.race([
		promise,
		new Promise((resolve, reject) =>
			setTimeout(() => reject(new Error("No answer in time")), 10000)
		),
	]);
}

function downloadTable(url) {
	return new Promise((resolve, reject) => {
		Papa.parse(url, {
			download: true,
			complete: (incomingData) => {
				const headers = incomingData.data.shift();
				const table = csvToArrayWithKeys(headers, incomingData.data);
				// An error page is not a table
				if (!table.length || headers[0].trim().startsWith("<")) {
					reject(new Error("Not a data table"));
				}
				resolve(table);
			},
			error: reject,
		});
	});
}

const urls = ["gear", "weapons"];

const VendorPromises = Promise.all(
	urls.map((url) =>
		fetch(`${getAppRootPath()}vendors/${url}.json?${new Date().toISOString()}`)
			.then((e) => e.json())
			.catch((error) => {
				console.warn(`Failed to parse ${url} vendor data:`, error);
				return []; // Return empty array if json() fails
			})
	)
).then((data) => {
	const gear = data[0].map((g) => {
		return {
			Name: g.rarity?.includes("named") ? g.name : g.brand,
			Slot: g.slot,
			Vendor: g.vendor,
		};
	});

	const weapons = data[1].map((g) => {
		return {
			Name: g.rarity?.includes("named")
				? g.name?.replace(/-.*/i, "").trim()
				: g.name,
			Vendor: g.vendor,
		};
	});
	const gearBySlot = groupArrayOfObjectsByKey(gear, "Slot");
	return {
		Gear: gearBySlot,
		Weapons: weapons,
	};
});

async function getRemoteVersion() {
	const path = getAppRootPath() + "DB.Version";
	// Disable browser cache for the DB version using new Date
	const response = await fetch(`${path}?${new Date().toISOString()}`);
	const version = (await response.text()).trim();
	// An error page is not a version
	if (!response.ok || !/^[\w.-]{1,20}$/.test(version)) {
		throw new Error("DB.Version is not a version");
	}
	return version;
}

// Nothing is saved until all tables are there, so a failed update keeps the old data
async function updateTables(sources, version) {
	const tables = await Promise.all(sources.map(({ url }) => downloadTable(url)));
	try {
		// Without the version key the saved tables are not used, they can be mixed
		localStorage.removeItem(VERSION_KEY);
		sources.forEach(({ key }, i) => {
			localStorage.setItem(key, JSON.stringify(tables[i]));
		});
		localStorage.setItem(DATE_KEY, Date.now());
		localStorage.setItem(VERSION_KEY, version);
	} catch (error) {
		console.warn("Failed to save the data tables:", error);
	}
	return tables;
}

async function loadTables(sources) {
	const savedVersion = localStorage.getItem(VERSION_KEY);
	const hasSavedTables =
		savedVersion !== null &&
		sources.every(({ key }) => localStorage.getItem(key));
	const version = await withTimeout(getRemoteVersion()).catch((error) => {
		console.warn("Failed to get the DB version:", error);
		return "";
	});
	// The data can change without a new version, so it is updated once a day.
	// No date counts as old, a date in the future too
	const isOld =
		Math.abs(Date.now() - localStorage.getItem(DATE_KEY)) > ONE_DAY;

	if (!hasSavedTables || (version && (version !== savedVersion || isOld))) {
		try {
			const update = updateTables(sources, version);
			// A slow update still finishes and is there on the next visit
			return await (hasSavedTables ? withTimeout(update) : update);
		} catch (error) {
			if (!hasSavedTables) {
				throw error;
			}
			console.warn("Failed to update the data tables:", error);
		}
	}
	return sources.map(({ key }) => JSON.parse(localStorage.getItem(key)));
}

const skillsData = {
	Skills: null,
	SkillStats: null,
	SkillMods: null,
};

const skillsDataSource = [
	{
		key: "Skills",
		url: import.meta.env.VUE_APP_DATA_URL_SKILLS,
	},
	{
		key: "SkillStats",
		url: import.meta.env.VUE_APP_DATA_URL_SKILL_STATS,
	},
	{
		key: "SkillMods",
		url: import.meta.env.VUE_APP_DATA_URL_SKILL_MODS,
	},
];

const weaponsData = {
	Weapons: null,
	WeaponAttributes: null,
	WeaponMods: null,
	WeaponTalents: null,
};

const weaponsDataSource = [
	{
		key: "Weapons",
		url: import.meta.env.VUE_APP_DATA_URL_WEAPONS,
	},
	{
		key: "WeaponAttributes",
		url: import.meta.env.VUE_APP_DATA_URL_WEAPON_ATTRIBUTES,
	},
	{
		key: "WeaponMods",
		url: import.meta.env.VUE_APP_DATA_URL_WEAPON_MODS,
	},
	{
		key: "WeaponTalents",
		url: import.meta.env.VUE_APP_DATA_URL_WEAPON_TALENTS,
	},
];

const specializationList = {
	Specialization: null,
};

const specializationListSource = [
	{
		key: "Specialization",
		url: import.meta.env.VUE_APP_DATA_URL_SPECIALIZATION,
	},
];

const gearData = {
	Chest: null,
	Gloves: null,
	Holster: null,
	Kneepads: null,
	Backpack: null,
	Mask: null,
	Attributes: null,
	GearMods: null,
	GearTalents: null,
	BrandSetBonuses: null,
	StatsMapping: null,
	BrandsData: null,
};

const wearableSource = [
	{
		key: "Chest",
		url: import.meta.env.VUE_APP_DATA_URL_CHEST,
	},
	{
		key: "Gloves",
		url: import.meta.env.VUE_APP_DATA_URL_GLOVES,
	},
	{
		key: "Holster",
		url: import.meta.env.VUE_APP_DATA_URL_HOLSTER,
	},
	{
		key: "Kneepads",
		url: import.meta.env.VUE_APP_DATA_URL_KNEEPADS,
	},
	{
		key: "Backpack",
		url: import.meta.env.VUE_APP_DATA_URL_BACKPACK,
	},
	{
		key: "Mask",
		url: import.meta.env.VUE_APP_DATA_URL_MASK,
	},
	{
		key: "Attributes",
		url: import.meta.env.VUE_APP_DATA_URL_GEAR_ATTRIBUTES,
	},
	{
		key: "GearMods",
		url: import.meta.env.VUE_APP_DATA_URL_GEAR_MODS,
	},
	{
		key: "GearTalents",
		url: import.meta.env.VUE_APP_DATA_URL_GEAR_TALENTS,
	},
	{
		key: "BrandSetBonuses",
		url: import.meta.env.VUE_APP_DATA_URL_BRAND_SET_BONUSES,
	},
	{
		key: "StatsMapping",
		url: import.meta.env.VUE_APP_DATA_URL_STATS_MAPPING,
	},
	{
		key: "BrandsData",
		url: import.meta.env.VUE_APP_DATA_URL_BRANDS_DATA,
	},
];

const sources = [
	[wearableSource, gearData],
	[weaponsDataSource, weaponsData],
	[skillsDataSource, skillsData],
	[specializationListSource, specializationList],
].flatMap(([group, list]) => group.map((source) => ({ ...source, list })));

Promise.all([loadTables(sources), VendorPromises])
	.then(([tables]) => {
		sources.forEach(({ key, list }, i) => {
			list[key] = Promise.resolve(tables[i]);
		});
		IsEverythingLoadedPromiseResolve();
	})
	.catch(IsEverythingLoadedPromiseReject);

export {
	IsEverythingLoadedPromise,
	gearData,
	skillsData,
	weaponsData,
	specializationList,
	VendorPromises as VendorData,
};
