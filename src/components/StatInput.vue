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
				this.$emit("update:modelValue", Number(value));
			},
		},
	};
</script>

<style></style>
