import { Subject, BehaviorSubject } from "rxjs";

import coreService from "./coreService";
import statsService from "./statsService";
import router from "../router";

const gearEncoderMap = {
	Mask: 0,
	Backpack: 1,
	Chest: 2,
	Gloves: 3,
	Holster: 4,
	Kneepads: 5,
	Primary: 6,
	Secondary: 7,
	SideArm: 8,
	Specialization: 9,
	Skill1: 10,
	Skill2: 11,
	0: "Mask",
	1: "Backpack",
	2: "Chest",
	3: "Gloves",
	4: "Holster",
	5: "Kneepads",
	6: "Primary",
	7: "Secondary",
	8: "SideArm",
	9: "Specialization",
	10: "Skill1",
	11: "Skill2",
};

import { IsEverythingLoadedPromise } from "./dataImporter";

import {
	compressToEncodedURIComponent,
	decompressFromEncodedURIComponent,
} from "lz-string";

import {
	wearableToIds,
	weaponToIds,
	skillToIds,
	specializationToIds,
} from "./buildLink";

// The link of the build on the page, undefined when it is empty
let currentLink = undefined;
// True from loading a link until the loaded build is encoded again
let isLoadingLink = false;
// True until the slots got the items of the link, they still hold the old build
let isWaitingForSlots = false;

coreService
	.subscribeAllSlotsData$()
	.subscribe(
		([
			Mask,
			Backpack,
			Chest,
			Gloves,
			Holster,
			Kneepads,
			Primary,
			Secondary,
			SideArm,
			Specialization,
			SHDLevels,
			Skill1,
			Skill2,
		]) => {
			const buildData = [
				...[Mask, Backpack, Chest, Gloves, Holster, Kneepads].map(wearableToIds),
				...[Primary, Secondary, SideArm].map(weaponToIds),
				specializationToIds(Specialization),
				...[Skill1, Skill2].map(skillToIds),
			].join(":");

			statsService.updateStats({
				gear: [Mask, Backpack, Chest, Gloves, Holster, Kneepads],
				weapons: [Primary, Secondary, SideArm],
				specialization: Specialization,
				SHDLevels,
				Skill1,
				Skill2,
			});

			if (isWaitingForSlots) {
				return;
			}

			let encodedBuild = undefined;

			// Lazy fix because of the new versioning an encoding will be triggered but all the values are 0
			if (Number(buildData.replaceAll("-", "").replaceAll(":", "")) !== 0) {
				encodedBuild = compressToEncodedURIComponent(buildData);
			}
			currentLink = encodedBuild;
			// A loaded link can be rewritten (old links get new fields), that replaces
			// the history entry, otherwise Back would lead to the same build again
			const replace = isLoadingLink;
			isLoadingLink = false;
			const _router = router;
			if (_router.currentRoute.value.params.encodedBuild !== encodedBuild) {
				if (encodedBuild) {
					router.push({
						name: "homeId",
						params: {
							encodedBuild: "" + encodedBuild,
						},
						replace,
					});
				} else {
					router.push({
						name: "home",
						replace,
					});
				}
			}
		}
	);

// A broken link counts as an empty build
const decompressLink = function(link) {
	try {
		return decompressFromEncodedURIComponent(link) || "";
	} catch (e) {
		return "";
	}
};

const urlDecoder = function(encodedBuild) {
	// The address also changes when the build is edited, nothing to load then
	if (encodedBuild === currentLink) {
		return;
	}
	currentLink = encodedBuild;
	isLoadingLink = true;
	isWaitingForSlots = true;
	// Lazy fix, the reference to the text changes if the promise is not resolved in time in production
	const _encodedBuild = encodedBuild;
	IsEverythingLoadedPromise.then(() => {
		console.log("Everything loaded and ready for decode");
		const splitted = decompressLink(_encodedBuild).split(":");
		// Every slot gets a value, also the ones the link does not have,
		// otherwise they would keep the items of the previous build
		for (let i = 0; gearEncoderMap[i]; i++) {
			const slotEncoded = splitted[i] || "0";
			// VERY LAZY FIX - TODO: Handle correctly the init of a weapon/gear slot before the data promise is resolved in the component created()
			setTimeout(() => {
				coreService.sendSlotInit(gearEncoderMap[i], slotEncoded);
			}, 100);
		}
		setTimeout(() => {
			isWaitingForSlots = false;
		}, 100);
	});
};

const decodedSlots = {
	Mask: new Subject(),
	Backpack: new Subject(),
	Chest: new Subject(),
	Gloves: new Subject(),
	Holster: new Subject(),
	Kneepads: new Subject(),
	Primary: new Subject(),
	Secondary: new Subject(),
	SideArm: new Subject(),
	Specialization: new Subject(),
	Skill1: new Subject(),
	Skill2: new Subject(),
};

const updatedInput$ = new Subject();
updatedInput$.subscribe((encodedBuild) => {
	urlDecoder(encodedBuild);
});

export { gearEncoderMap, urlDecoder, updatedInput$ };
