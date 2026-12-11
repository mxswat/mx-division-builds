import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue2";

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), "");
	return {
		base: env.BASE_URL || "/",
		envPrefix: "VUE_APP_",
		plugins: [
			vue({
				// images in templates point at public/, keep them as plain urls like before
				template: { transformAssetUrls: false },
			}),
		],
		resolve: {
			extensions: [".mjs", ".js", ".json", ".vue"],
		},
		css: {
			preprocessorOptions: {
				scss: {
					silenceDeprecations: ["import", "global-builtin", "color-functions", "slash-div", "if-function"],
				},
			},
		},
		server: {
			port: 8080,
		},
	};
});
