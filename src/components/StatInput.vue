<template>
	<input
		class="stat-value"
		type="number"
		step="0.1"
		:max="max"
		:value="modelValue"
		:placeholder="max"
		v-on:input="updateValue($event.target.value)"
	/>
</template>

<script>
	export default {
		name: "StatInput",
		emits: ["update:modelValue"],
		props: {
			modelValue: null,
			max: null,
		},
		methods: {
			updateValue: function(value) {
				// Number("") is 0, an empty box is not set. It is also empty after
				// typing only the minus of a negative value
				this.$emit("update:modelValue", value === "" ? undefined : Number(value));
			},
		},
	};
</script>

<style></style>
