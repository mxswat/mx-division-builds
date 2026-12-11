import js from "@eslint/js";
import pluginVue from "eslint-plugin-vue";
import globals from "globals";

export default [
	js.configs.recommended,
	...pluginVue.configs["flat/vue2-essential"],
	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
		},
		rules: {
			"no-console": "off",
			"no-debugger": "off",
			"no-unused-vars": "off",
			"no-unused-labels": "off",
			// rules added in newer eslint and eslint-plugin-vue, off for now to keep the old baseline
			"no-useless-assignment": "off",
			"no-constant-binary-expression": "off",
			"vue/multi-word-component-names": "off",
			"vue/no-mutating-props": "off",
			"vue/no-useless-template-attributes": "off",
		},
		linterOptions: {
			reportUnusedDisableDirectives: "off",
		},
	},
	{
		ignores: ["dist*/", "node_modules/"],
	},
];
