<template>
	<ComboboxRoot
		ref="root"
		as="div"
		:dir="dir"
		class="v-select"
		:class="stateClasses"
		:open="open"
		:model-value="selectedOption"
		:by="optionComparator"
		:disabled="disabled"
		ignore-filter
		:reset-search-term-on-blur="false"
		:reset-search-term-on-select="false"
		:highlight-on-hover="false"
		@update:open="onOpenChange"
		@update:model-value="select"
	>
		<ComboboxAnchor
			as="div"
			:id="`vs${uid}__combobox`"
			class="vs__dropdown-toggle"
			role="combobox"
			:aria-expanded="open.toString()"
			:aria-owns="`vs${uid}__listbox`"
			aria-label="Search for option"
			@mousedown="toggleDropdown($event)"
		>
			<div
				class="vs__selected-options"
				ref="selectedOptions"
				@keydown.capture="onSearchKeyDown"
			>
				<span
					v-for="option in selectedValue"
					:key="getOptionKey(option)"
					class="vs__selected"
				>
					<slot name="selected-option" v-bind="normalizeOptionForSlot(option)">
						{{ getOptionLabel(option) }}
					</slot>
				</span>
				<ComboboxInput as-child v-model="search" :display-value="() => ''">
					<slot name="search" v-bind="scope.search">
						<input
							class="vs__search"
							v-bind="scope.search.attributes"
							v-on="scope.search.events"
						/>
					</slot>
				</ComboboxInput>
			</div>
			<div class="vs__actions">
				<button
					v-show="showClearButton"
					:disabled="disabled"
					@click="clearSelection"
					type="button"
					class="vs__clear"
					title="Clear Selected"
					aria-label="Clear Selected"
					ref="clearButton"
				>
					<Deselect />
				</button>
				<OpenIndicator role="presentation" class="vs__open-indicator" />
				<div class="vs__spinner" v-show="false">Loading...</div>
			</div>
		</ComboboxAnchor>
		<Transition name="vs__fade">
			<ComboboxContent
				v-if="open"
				as="ul"
				force-mount
				ref="dropdownMenu"
				:id="`vs${uid}__listbox`"
				class="vs__dropdown-menu"
				role="listbox"
				tabindex="-1"
				@mousedown.prevent
				@escape-key-down.prevent
			>
				<ComboboxItem
					v-for="(option, index) in filteredOptions"
					:key="getOptionKey(option)"
					:value="option"
					as="li"
					role="option"
					:id="`vs${uid}__option-${index}`"
					class="vs__dropdown-option"
					:class="{
						'vs__dropdown-option--selected': isOptionSelected(option),
						'vs__dropdown-option--highlight': index === typeAheadPointer,
					}"
					@mouseover="typeAheadPointer = index"
				>
					<slot name="option" v-bind="normalizeOptionForSlot(option)">
						{{ getOptionLabel(option) }}
					</slot>
				</ComboboxItem>
				<li v-if="filteredOptions.length === 0" class="vs__no-options">
					Sorry, no matching options.
				</li>
			</ComboboxContent>
			<ul
				v-else
				:id="`vs${uid}__listbox`"
				role="listbox"
				style="display: none; visibility: hidden;"
			></ul>
		</Transition>
	</ComboboxRoot>
</template>

<script>
	import {
		ComboboxAnchor,
		ComboboxContent,
		ComboboxInput,
		ComboboxItem,
		ComboboxRoot,
	} from "reka-ui";
	import OpenIndicator from "./OpenIndicator.vue";
	import Deselect from "./Deselect.vue";

	/*
		Our own select, built on the Reka UI Combobox. It renders the same markup
		and class names as vue-select 3.11.2 did, so the copied vue-select styles
		in src/style/vue-select apply unchanged, and it supports the props, events
		and slots this app uses from vue-select.
	*/

	let uidCounter = 0;

	function sortAndStringify(sortable) {
		const ordered = {};
		Object.keys(sortable)
			.sort()
			.forEach((key) => {
				ordered[key] = sortable[key];
			});
		return JSON.stringify(ordered);
	}

	export default {
		name: "VSelect",
		components: {
			ComboboxAnchor,
			ComboboxContent,
			ComboboxInput,
			ComboboxItem,
			ComboboxRoot,
			OpenIndicator,
			Deselect,
		},
		props: {
			modelValue: {},
			options: { type: Array, default: () => [] },
			disabled: { type: Boolean, default: false },
			clearable: { type: Boolean, default: true },
			searchable: { type: Boolean, default: true },
			placeholder: { type: String, default: "" },
			label: { type: String, default: "label" },
			reduce: { type: Function, default: (option) => option },
			filterBy: {
				type: Function,
				default(option, label, search) {
					return (label || "").toLowerCase().indexOf(search.toLowerCase()) > -1;
				},
			},
			filter: { type: Function, default: null },
			dir: { type: String, default: "auto" },
		},
		emits: [
			"update:modelValue",
			"option:selecting",
			"option:selected",
			"search:focus",
			"search:blur",
			"open",
			"close",
		],
		data() {
			return {
				uid: uidCounter++,
				search: "",
				open: false,
				typeAheadPointer: -1,
			};
		},
		computed: {
			selectedValue() {
				return this.modelValue ? [].concat(this.modelValue) : [];
			},
			selectedOption() {
				return this.selectedValue.length ? this.selectedValue[0] : undefined;
			},
			filteredOptions() {
				const optionList = [].concat(this.options);
				if (!this.search.length) return optionList;
				if (this.filter) return this.filter(optionList, this.search, this);
				return optionList.filter((option) => {
					let label = this.getOptionLabel(option);
					if (typeof label === "number") label = label.toString();
					return this.filterBy(option, label, this.search);
				});
			},
			isValueEmpty() {
				return this.selectedValue.length === 0;
			},
			showClearButton() {
				return this.clearable && !this.open && !this.isValueEmpty;
			},
			searchPlaceholder() {
				return this.isValueEmpty && this.placeholder ? this.placeholder : undefined;
			},
			stateClasses() {
				return {
					"vs--open": this.open,
					"vs--single": true,
					"vs--searching": !!this.search,
					"vs--searchable": this.searchable,
					"vs--unsearchable": !this.searchable,
					"vs--disabled": this.disabled,
				};
			},
			scope() {
				return {
					search: {
						attributes: {
							disabled: this.disabled,
							placeholder: this.searchPlaceholder,
							readonly: !this.searchable,
							"aria-autocomplete": "list",
							"aria-labelledby": `vs${this.uid}__combobox`,
							"aria-controls": `vs${this.uid}__listbox`,
							type: "search",
							autocomplete: "off",
							value: this.search,
						},
						events: {
							blur: this.onSearchBlur,
							focus: this.onSearchFocus,
							input: (e) => (this.search = e.target.value),
						},
					},
				};
			},
		},
		watch: {
			open(isOpen) {
				this.$emit(isOpen ? "open" : "close");
			},
			filteredOptions() {
				// like vue-select, point at the first option whenever the list changes
				if (this.filteredOptions.length) this.typeAheadPointer = 0;
			},
			typeAheadPointer() {
				this.$nextTick(() => this.maybeAdjustScroll());
			},
		},
		methods: {
			getOptionLabel(option) {
				if (typeof option === "object" && option !== null) {
					return option[this.label];
				}
				return option;
			},
			getOptionKey(option) {
				if (typeof option !== "object" || option === null) return option;
				try {
					return Object.prototype.hasOwnProperty.call(option, "id")
						? option.id
						: sortAndStringify(option);
				} catch (e) {
					return undefined;
				}
			},
			optionComparator(a, b) {
				if (a === undefined || b === undefined || a === null || b === null) return a === b;
				return this.getOptionKey(a) === this.getOptionKey(b);
			},
			isOptionSelected(option) {
				return this.selectedValue.some((value) => this.optionComparator(value, option));
			},
			normalizeOptionForSlot(option) {
				return typeof option === "object" ? option : { [this.label]: option };
			},
			searchEl() {
				return this.$refs.selectedOptions
					? this.$refs.selectedOptions.querySelector("[type=search]")
					: null;
			},
			select(option) {
				if (option === undefined) return;
				this.$emit("option:selecting", option);
				if (!this.isOptionSelected(option)) {
					this.$emit("update:modelValue", option === null ? null : this.reduce(option));
					this.$emit("option:selected", option);
				}
				this.onAfterSelect();
			},
			onAfterSelect() {
				this.open = false;
				const searchEl = this.searchEl();
				if (searchEl) searchEl.blur();
				this.search = "";
			},
			clearSelection() {
				this.$emit("update:modelValue", null);
			},
			onOpenChange(value) {
				// Reka closes the list on a click outside; search:blur is emitted by
				// the search input blur that comes with it, like vue-select did
				if (!value) this.open = false;
			},
			toggleDropdown(event) {
				const searchEl = this.searchEl();
				const targetIsNotSearch = event.target !== searchEl;
				if (targetIsNotSearch) event.preventDefault();
				const clearButton = this.$refs.clearButton;
				if (!searchEl || (clearButton && clearButton.contains(event.target))) {
					event.preventDefault();
					return;
				}
				if (this.open && targetIsNotSearch) {
					searchEl.blur();
				} else if (!this.disabled) {
					this.open = true;
					searchEl.focus();
				}
			},
			closeSearchOptions() {
				this.open = false;
				this.$emit("search:blur");
			},
			onSearchFocus() {
				this.open = true;
				this.$emit("search:focus");
			},
			onSearchBlur() {
				this.search = "";
				this.closeSearchOptions();
			},
			// Keyboard handling is the same as vue-select: arrows move the
			// highlighted option, Enter picks it, Escape clears the search or closes.
			// It runs in the capture phase so the Reka list keyboard handling,
			// which highlights differently, does not run as well.
			onSearchKeyDown(e) {
				const handlers = {
					ArrowUp: () => this.typeAheadUp(),
					ArrowDown: () => this.typeAheadDown(),
					Enter: () => this.typeAheadSelect(),
					Escape: () => this.onEscape(),
				};
				const handler = handlers[e.key];
				if (!handler || e.isComposing) return;
				if (e.key !== "Escape") e.preventDefault();
				e.stopPropagation();
				handler();
			},
			onEscape() {
				const searchEl = this.searchEl();
				if (!this.search.length) {
					if (searchEl) searchEl.blur();
				} else {
					this.search = "";
				}
			},
			typeAheadUp() {
				if (this.typeAheadPointer > 0) this.typeAheadPointer--;
			},
			typeAheadDown() {
				if (this.typeAheadPointer < this.filteredOptions.length - 1) this.typeAheadPointer++;
			},
			typeAheadSelect() {
				const option = this.filteredOptions[this.typeAheadPointer];
				if (option !== undefined) this.select(option);
			},
			maybeAdjustScroll() {
				const menu = this.$refs.dropdownMenu && this.$refs.dropdownMenu.$el;
				const optionEl = menu && menu.children ? menu.children[this.typeAheadPointer] : null;
				if (!optionEl) return;
				const bounds = menu.getBoundingClientRect();
				const { top, bottom, height } = optionEl.getBoundingClientRect();
				if (top < bounds.top) {
					menu.scrollTop = optionEl.offsetTop;
				} else if (bottom > bounds.bottom) {
					menu.scrollTop = optionEl.offsetTop - (bounds.height - height);
				}
			},
		},
	};
</script>
