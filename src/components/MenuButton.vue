<template>
	<label
		class="v-select"
		:class="stateClasses"
		style="user-select: none; cursor: pointer;"
		tabindex="0"
		role="checkbox"
		@keydown.space.prevent="keyToggle"
	>
		<input
			type="checkbox"
			style="display: none; visibility: hidden;"
			:name="name"
			:checked="modelValue"
			:disabled="disabled"
			tabindex="-1"
			@change.stop="toggle"
		/>
		<div class="vs__dropdown-toggle">
			<div class="vs__selected-options">
				<div class="vs__search">{{ label }}</div>
			</div>
			<div class="vs__actions">
				<v-select-open-indicator
					role="presentation"
					class="vs__open-indicator"
				></v-select-open-indicator>
			</div>
		</div>
	</label>
</template>

<script>
	/*
    This component is a toggle button that can be used to show/hide other
    content such as menus or expander panels.

    It is designed to match the style and appearance of the vue-select control.
    As such, it exclusively uses CSS styling classes from vue-select as well as the
    OpenIndicator component for the down-arrow on the right side of the button.

    It uses our own v-select-open-indicator component for the arrow.
  */
	export default {
		name: "MenuButton",
		emits: ["update:modelValue", "change"],
		props: {
			modelValue: {
				type: Boolean,
				default: false,
			},
			name: {
				type: String,
			},
			disabled: {
				type: Boolean,
				default: false,
			},
			tag: {
				type: String,
			},
			sync: {
				type: Boolean,
				default: false,
			},
			label: {
				type: String,
			},
		},
		computed: {
			stateClasses() {
				return {
					"vs--open": this.toggled,
					"vs--disabled": this.disabled,
				};
			},
		},
		watch: {
			modelValue(value) {
				if (this.sync) {
					this.toggled = !!value;
				}
			},
		},
		data() {
			return {
				toggled: !!this.modelValue,
			};
		},
		methods: {
			keyToggle(event) {
				if (this.disabled) {
					return;
				}
				this.toggle(event);
			},
			toggle(event) {
				const toggled = !this.toggled;
				if (!this.sync) {
					this.toggled = toggled;
				}
				this.$emit("update:modelValue", toggled);
				this.$emit("change", {
					value: toggled,
					tag: this.tag,
					srcEvent: event,
				});
			},
		},
	};
</script>

<style></style>
