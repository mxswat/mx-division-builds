import { createRouter, createWebHashHistory } from "vue-router";
import InventoryGUI from "./components/InventoryGUI";

const router = createRouter({
	// hash history keeps shared links in the same "#/<build>" form as before
	history: createWebHashHistory(),
	routes: [
		{
			path: "/",
			name: "home",
			component: InventoryGUI,
		},
		{
			path: "/:encodedBuild",
			name: "homeId",
			component: InventoryGUI,
			props: true,
		},
	],
});
export default router;
