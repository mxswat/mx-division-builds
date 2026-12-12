import { createApp } from "vue";
import App from "./App.vue";
import router from "./router";
import VSelect from "./components/VSelect/VSelect.vue";
import OpenIndicator from "./components/VSelect/OpenIndicator.vue";
import VDialog from "./components/Modal/VDialog.vue";
import ModalHost from "./components/Modal/ModalHost.vue";

const app = createApp(App);

app.use(router);

app.component("v-select", VSelect);

// This is used by our custom MenuButton component
app.component("v-select-open-indicator", OpenIndicator);

app.component("v-dialog", VDialog);
app.component("ModalHost", ModalHost);

app.mount("#app");
