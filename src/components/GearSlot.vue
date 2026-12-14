<template>
	<div class="gear-container">
		<template v-if="!isGearSelected()">
			<span @click="openGearModal()" class="no-element-selected">
				<p>CHOOSE YOUR GEAR</p>
			</span>
		</template>
		<template v-else>
			<div
				class="slot-element gear-name"
				v-bind:class="[qualityToCSS(currentGear.quality)]"
				v-on:click="openGearModal()"
			>
				<div v-if="isNamedGear(currentGear)" class="named-container">
					<img src="icons/named.png" class="named-logo" />
					<span> {{ currentGear.itemName }} ({{ currentGear.brand }}) </span>
				</div>
				<div v-else>{{ currentGear.itemName }}</div>
			</div>
			<!-- <div class="brand-name">{{ currentGear.brand }}</div> -->
			<div class="slot-element stat-edit core-attribute">
				<v-select
					placeholder="Core attribute"
					:clearable="false"
					v-model="currentGear.core"
					:options="filterGearCores()"
				>
					<template v-slot:option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.core[option.Type]"
						/>
						<span class="attribute-label">{{ option.label }}</span>
						<span class="attribute-value">{{ option.Max }}</span>
					</template>
					<template #selected-option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.core[option.Type]"
						/>
						<span class="attribute-label">{{ option.label }}</span>
					</template>
				</v-select>
				<StatInput
					v-if="currentGear.core"
					v-model="currentGear.core.StatValue"
					v-bind:max="currentGear.core.Max"
				></StatInput>
			</div>
			<!-- Core Two -->
			<div
				v-if="currentGear.coreTwo"
				class="slot-element stat-edit core-attribute"
			>
				<v-select
					placeholder="Core two attribute"
					:clearable="false"
					v-model="currentGear.coreTwo"
					:options="[]"
				>
					<template v-slot:option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.core[option.Type]"
						/>
						<span class="attribute-label">{{ option.label }}</span>
						<span class="attribute-value">{{ option.Max }}</span>
					</template>
					<template #selected-option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.core[option.Type]"
						/>
						<span class="attribute-label">{{ option.label }}</span>
					</template>
				</v-select>
				<StatInput
					v-if="currentGear.coreTwo"
					v-model="currentGear.coreTwo.StatValue"
					v-bind:max="currentGear.coreTwo.Max"
				></StatInput>
			</div>
			<!-- Core Three -->
			<div
				v-if="currentGear.coreThree"
				class="slot-element stat-edit core-attribute"
			>
				<v-select
					placeholder="Core three attribute"
					:clearable="false"
					v-model="currentGear.coreThree"
					:options="[]"
				>
					<template v-slot:option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.core[option.Type]"
						/>
						<span class="attribute-label">{{ option.label }}</span>
						<span class="attribute-value">{{ option.Max }}</span>
					</template>
					<template #selected-option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.core[option.Type]"
						/>
						<span class="attribute-label">{{ option.label }}</span>
					</template>
				</v-select>
				<StatInput
					v-if="currentGear.coreThree"
					v-model="currentGear.coreThree.StatValue"
					v-bind:max="currentGear.coreThree.Max"
				></StatInput>
			</div>
			<!-- Attribute 3 -->
			<div
				class="slot-element stat-edit attribute-three"
				v-if="currentGear.filters.attributeThree"
			>
				<v-select
					placeholder="Minor attribute Three"
					:clearable="false"
					:options="
						filterGearAttributes(
							gearAttributes,
							undefined,
							currentGear.filters.attributeThree
						)
					"
					v-model="currentGear.attributeThree"
					label="Stat"
				>
					<template v-slot:option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.attribute[option.Type]"
						/>
						<span class="attribute-label">{{ option.Stat }}</span>
						<span class="attribute-value">{{ option.Max }}</span>
					</template>
					<template #selected-option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.attribute[option.Type]"
						/>
						<span class="attribute-label">{{ option.Stat }}</span>
					</template>
				</v-select>
				<StatInput
					v-if="currentGear.attributeThree"
					v-model="currentGear.attributeThree.StatValue"
					v-bind:max="currentGear.attributeThree.Max"
				></StatInput>
			</div>
			<!-- Attribute 1 -->
			<div
				class="slot-element stat-edit attribute-one"
				v-if="currentGear.filters.attributeOne"
			>
				<v-select
					placeholder="Minor attribute 1"
					:clearable="false"
					:options="
						filterGearAttributes(
							gearAttributes,
							currentGear.attributeTwo,
							currentGear.filters.attributeOne
						)
					"
					v-model="currentGear.attributeOne"
					label="Stat"
				>
					<template v-slot:option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.attribute[option.Type]"
						/>
						<span class="attribute-label">{{ option.Stat }}</span>
						<span class="attribute-value">{{ option.Max }}</span>
					</template>
					<template #selected-option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.attribute[option.Type]"
						/>
						<span class="attribute-label">{{ option.Stat }}</span>
					</template>
				</v-select>
				<StatInput
					v-if="currentGear.attributeOne"
					v-model="currentGear.attributeOne.StatValue"
					v-bind:max="currentGear.attributeOne.Max"
				></StatInput>
			</div>
			<!-- Attribute 2 -->
			<div
				class="slot-element stat-edit attribute-two"
				v-if="currentGear.filters.attributeTwo"
			>
				<v-select
					placeholder="Minor attribute 2"
					:clearable="false"
					:options="
						filterGearAttributes(
							gearAttributes,
							currentGear.attributeOne,
							currentGear.filters.attributeTwo
						)
					"
					v-model="currentGear.attributeTwo"
					label="Stat"
				>
					<template v-slot:option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.attribute[option.Type]"
						/>
						<span class="attribute-label">{{ option.Stat }}</span>
						<span class="attribute-value">{{ option.Max }}</span>
					</template>
					<template #selected-option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.attribute[option.Type]"
						/>
						<span class="attribute-label">{{ option.Stat }}</span>
					</template>
				</v-select>
				<StatInput
					v-if="currentGear.attributeTwo"
					v-model="currentGear.attributeTwo.StatValue"
					v-bind:max="currentGear.attributeTwo.Max"
				></StatInput>
			</div>
			<!-- Mod -->
			<div
				class="slot-element stat-edit mod-slot"
				v-if="currentGear.filters.mod"
			>
				<v-select
					placeholder="Mod"
					:clearable="false"
					:options="gearMods"
					v-model="currentGear.mod"
					label="Stat"
				>
					<template v-slot:option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.mod[option.Type]"
						/>
						<span class="attribute-label">{{ option.Stat }}</span>
						<span class="attribute-value">{{ option.Max }}</span>
					</template>
					<template #selected-option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.mod[option.Type]"
						/>
						<span class="attribute-label">{{ option.Stat }}</span>
					</template>
				</v-select>
				<StatInput
					v-if="currentGear.mod"
					v-model="currentGear.mod.StatValue"
					v-bind:max="currentGear.mod.Max"
				></StatInput>
			</div>
			<!-- Mod 2 -->
			<div
				class="slot-element stat-edit mod-slot"
				v-if="currentGear.filters.modTwo"
			>
				<v-select
					placeholder="Mod 2"
					:clearable="false"
					:options="gearMods"
					v-model="currentGear.modTwo"
					label="Stat"
				>
					<template v-slot:option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.mod[option.Type]"
						/>
						<span class="attribute-label">{{ option.Stat }}</span>
						<span class="attribute-value">{{ option.Max }}</span>
					</template>
					<template #selected-option="option">
						<img
							class="attribute-image"
							v-bind:src="typeToImgSrc.mod[option.Type]"
						/>
						<span class="attribute-label">{{ option.Stat }}</span>
					</template>
				</v-select>
				<StatInput
					v-if="currentGear.modTwo"
					v-model="currentGear.modTwo.StatValueModTwo"
					v-bind:max="currentGear.modTwo.Max"
				></StatInput>
			</div>
			<div
				class="slot-element talent"
				v-if="gearTalents.length > 0 || this.currentGear.talent"
			>
				<TalentSelect
					v-model="currentGear.talent"
					v-bind:talentList="filterGearTalents(gearTalents)"
					:placeholder="'Talent'"
				>
				</TalentSelect>
			</div>
			<div
				v-if="whereIsAvailable(currentGear)"
				style="text-align: right"
				class="slot-element"
			>
				Sold at <b>{{ whereIsAvailable(currentGear) }}</b>
			</div>
		</template>
	</div>
</template>

<script>
	import { openGearModal } from "../utils/modalService";
	import { GearBase } from "../utils/classes";
	import {
		typeToImgSrc,
		coreAttributes,
		qualityToCss,
		getUniqueObject,
	} from "../utils/utils";
	import { gearData, VendorData } from "../utils/dataImporter";
	import StatInput from "./StatInput";
	import TalentSelect from "./GearSlot/TalentSelect";
	import coreService from "../utils/coreService";
	import { splitSlot, fieldToValue } from "../utils/buildLink";

	export default {
		name: "GearSlot",
		components: { StatInput, TalentSelect },
		props: {
			name: undefined,
			init: null,
		},
		data() {
			return {
				gearList: [],
				currentGear: new GearBase(),
				coreAttributes: [],
				typeToImgSrc: null,
				gearMods: null,
				gearAttributes: null,
				gearTalents: null,
				allTalents: null,
				allGearAttributes: null,
				vendorGear: [],
				isMementoSelected: false,
			};
		},
		methods: {
			qualityToCSS(quality) {
				return qualityToCss[quality];
			},
			isGearSelected() {
				return this.currentGear && this.currentGear.itemName;
			},
			onModalClose(data) {
				if (!data) {
					this.currentGear = undefined;
					return;
				}
				this.currentGear = new GearBase(data);
				this.currentGear.core = this.coreAttributes.find(
					(attribute) => attribute.label === this.currentGear.filters.core
				);
				this.setFixedStats();
				this.currentGear.attributeOne = this.findAttribute(
					this.currentGear.filters.attributeOne
				);
				this.currentGear.attributeTwo = this.findAttribute(
					this.currentGear.filters.attributeTwo
				);
				if (data.Talent !== null) {
					this.currentGear.talent = this.allTalents.find((talent) => {
						return talent.Talent === this.currentGear.filters.talent;
					});
				}
			},
			// Named items have their own version of some attributes
			findAttribute(stat) {
				const attributes = this.allGearAttributes.filter(
					(attribute) => attribute.Stat === stat
				);
				return (
					(this.currentGear.quality === "Named" &&
						attributes.find((attribute) => attribute.Quality === "N")) ||
					attributes[0]
				);
			},
			// The stats that only depend on the item
			setFixedStats() {
				// Own copies, core one can be the same stat with another value
				const findCore = (label) => {
					const core = coreAttributes.find((core) => core.label === label);
					return core && { ...core };
				};
				const { filters } = this.currentGear;
				this.currentGear.coreTwo = findCore(filters.coreTwo);
				this.currentGear.coreThree = findCore(filters.coreThree);
				this.currentGear.attributeThree = this.findAttribute(
					filters.attributeThree
				);
			},
			openGearModal() {
				openGearModal(this.gearList, this.name, this.onModalClose);
			},
			initGearMods() {
				gearData.GearMods.then((res) => {
					this.gearMods = getUniqueObject(res);
					this.gearMods.sort((a, b) => (a.Stat > b.Stat ? 1 : -1));

					if (this.gearMods.length) {
						// push a dummy attribute onto the front of the list
						this.gearMods.unshift({
							Quality: "A",
							Type: "B",
							Stat: "(Blank)",
							Max: "",
							index: -1,
						});
					}
				});
			},
			initGearAttributes() {
				gearData.Attributes.then((attributes) => {
					this.allGearAttributes = getUniqueObject(attributes);
					this.gearAttributes = this.allGearAttributes.filter((attribute) => {
						return attribute.Quality === "A";
					});
					this.gearAttributes.sort((a, b) => (a.Stat > b.Stat ? 1 : -1));

					if (this.gearAttributes.length) {
						// push a dummy attribute onto the front of the list
						this.gearAttributes.unshift({
							Quality: "A",
							Type: "B",
							Stat: "(Blank)",
							Max: "",
							index: -1,
						});
					}
				});
			},
			initGearTalentsList() {
				// At the moment I don't need to divide the talent by gear
				// So, no separate files
				gearData.GearTalents.then((talents) => {
					this.allTalents = talents;
					this.gearTalents = talents
						.filter((talent) => {
							return talent.Slot === this.name && talent.Quality === "A";
						})
						.sort(function(a, b) {
							if (a.Talent < b.Talent) {
								return -1;
							}
							if (a.Talent > b.Talent) {
								return 1;
							}
							return 0;
						});

					if (this.gearTalents.length) {
						// push a dummy talent onto the front of the list
						this.gearTalents.unshift({
							Quality: "A",
							Slot: this.name,
							Talent: "(Blank)",
							Desc: "",
							"Attr.": "",
							Val: "",
							index: -1,
						});
					}
				});
			},
			filterGearCores() {
				if (this.currentGear.quality === "Exotic") {
					return [];
				}
				if (this.currentGear.itemName === "Picaro's Holster") {
					return this.coreAttributes.filter((core) => {
						return core.Type !== "O";
					});
				}
				return this.coreAttributes;
			},
			filterGearAttributes(attributes, otherAttribute, filter) {
				// TODO  Clean code like I did for filterWeaponModsByType();
				switch (this.currentGear.quality) {
					case "Exotic": {
						attributes = [];
						break;
					}
					case "Named":
						// If it is longer than 1 is clearly a name on not just A,O or U
						if (filter.length > 1) {
							attributes = [];
						}
						break;
					case "Gearset":
						break;
					default:
						break;
				}
				return attributes.filter((attribute) => {
					return !otherAttribute
						? true
						: otherAttribute.Stat !== attribute.Stat;
				});
			},
			filterGearTalents(talents) {
				const result =
					!this.isNamedTalent(this.currentGear.filters) &&
					this.currentGear.quality !== "Exotic"
						? talents
						: [];
				return result;
			},
			isNamedTalent(currentGearFilters) {
				return currentGearFilters.talent !== "A";
			},
			isNamedGear() {
				return this.currentGear.quality === "Named";
			},
			initGearData() {
				coreService.getSlotInit$(this.name).subscribe((ids) => {
					const splittedIdS = splitSlot(ids, "gear");
					const gearId = parseInt([splittedIdS[0]]);
					if (gearId) {
						const fromUrlGear = new GearBase(
							this.gearList.find((gear) => gear.index === gearId)
						);
						this.currentGear = fromUrlGear;
						this.currentGear.attributeOne = this.allGearAttributes.find(
							(attribute) => attribute.index === parseInt(splittedIdS[1])
						);
						this.currentGear.attributeTwo = this.allGearAttributes.find(
							(attribute) => attribute.index === parseInt(splittedIdS[2])
						);
						this.currentGear.core = this.coreAttributes.find(
							(attribute) => attribute.index === parseInt(splittedIdS[3])
						);
						this.setFixedStats();
						if (fromUrlGear.quality === "Exotic" && this.currentGear.coreTwo) {
							this.currentGear.core = this.coreAttributes.find(
								(attribute) => attribute.label === fromUrlGear.filters.core
							);
						}
						if (fromUrlGear.filters.attributeThree === "A") {
							// Free to choose on Ammo Dump, links before 2026-12 do not have it
							this.currentGear.attributeThree = this.allGearAttributes.find(
								(attribute) => attribute.index === parseInt(splittedIdS[16])
							);
						}
						// Places of the typed values in the link, see wearableToIds
						const valueFields = {
							core: 6,
							attributeOne: 7,
							attributeTwo: 8,
							mod: 9,
							coreTwo: 12,
							coreThree: 13,
							modTwo: 15,
							attributeThree: 17,
						};
						if (fromUrlGear.quality === "Named") {
							// Old links can have the wrong version of a fixed attribute,
							// a typed value does not fit the right one then
							["attributeOne", "attributeTwo"].forEach((stat) => {
								const fixed = this.findAttribute(fromUrlGear.filters[stat]);
								if (fixed && fixed !== this.currentGear[stat]) {
									this.currentGear[stat] = fixed;
									splittedIdS[valueFields[stat]] = "0";
								}
							});
						}
						if (
							fromUrlGear.itemName === "Claws Out" &&
							this.currentGear.attributeTwo === this.currentGear.attributeOne
						) {
							// Opening a Claws Out link used to write Melee Damage twice
							this.currentGear.attributeTwo = undefined;
						}
						this.currentGear.mod = this.gearMods.find(
							(mod) => mod.index === parseInt(splittedIdS[4])
						);
						this.currentGear.modTwo = this.gearMods.find(
							(mod) => mod.index === parseInt(splittedIdS[14])
						);
						this.currentGear.talent = this.allTalents.find(
							(talent) => talent.index === parseInt(splittedIdS[5])
						);

						// Values left over from the previous build go first, two stats
						// can be the same object
						Object.keys(valueFields).forEach((stat) => {
							delete this.currentGear[stat]?.StatValue;
							delete this.currentGear[stat]?.StatValueModTwo;
						});
						for (const stat in valueFields) {
							const currentStatToUpdate = this.currentGear[stat];
							const valueToImport = fieldToValue(splittedIdS[valueFields[stat]]);
							if (currentStatToUpdate && valueToImport !== undefined) {
								// Assigning through the reactive object so it stays reactive and
								// to trigger watch deep when it changes into StatInput
								const key = stat === "modTwo" ? "StatValueModTwo" : "StatValue";
								currentStatToUpdate[key] = valueToImport;
							}
						}
					} else {
						// empty in this build, same as "Empty Slot" in the modal
						this.currentGear = undefined;
					}
				});
			},
			initWearableList() {
				gearData[this.name].then((values) => {
					this.gearList = values;
				});
			},
			whereIsAvailable(gear) {
				if (!this.vendorGear || this.vendorGear.length === 0) {
					return null;
				}
				const found = this.vendorGear.find(
					(item) => item?.Name === gear.itemName
				);
				return found?.Vendor;
			},
			clearGearSlot() {
				this.currentGear.name = null;
				this.currentGear = null;
			},
			clearStatSlot(slotStat) {
				// do not clear certain stats from exotics and named
				if (
					(this.currentGear.quality === "Exotic" && slotStat !== "mod") ||
					(this.currentGear.quality === "Named" && slotStat === "talent")
				)
					return;

				this.currentGear[slotStat] = null;
			},
		},
		created() {
			this.coreAttributes = getUniqueObject(coreAttributes);
			this.typeToImgSrc = typeToImgSrc;
			this.initWearableList();
			this.initGearMods();
			this.initGearAttributes();
			this.initGearTalentsList();
			this.initGearData();
			VendorData.then((vendorGear) => {
				this.vendorGear = vendorGear.Gear[this.name];
			});
		},
		watch: {
			currentGear: {
				handler: function(val, oldVal) {
					// do not do anything no gear selected or item to un-equip (Blank)
					if (this.currentGear) {
						const props = [
							{ attributeOne: "Stat" },
							{ attributeTwo: "Stat" },
							{ attributeThree: "Stat" },
							{ mod: "Stat" },
							{ modTwo: "Stat" },
							{ talent: "Talent" },
						];
						props.forEach((prop) => {
							for (const property in prop) {
								if (
									val[property] &&
									val[property][prop[property]] === "(Blank)"
								) {
									val[property] = null;
								}
							}
						});
					}
					coreService.sendSlotData(this.name, val);
				},
				deep: true,
			},
		},
	};
</script>

<style lang="scss">
	.gear-container {
		height: 100%;
		color: white;
	}

	// attribute-label
	.attribute-value {
		margin-left: auto;
	}

	.clear-slot {
		color: red;
	}

	.clear-slot-stat {
		color: red;
	}
</style>
