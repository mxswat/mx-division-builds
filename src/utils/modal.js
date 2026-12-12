import { markRaw, nextTick, reactive } from "vue";

// Our own small replacement for the vue-js-modal plugin API:
// modal.show(component, props, options, events) opens a dynamic modal,
// modal.show("dialog", params) opens the shared dialog rendered by <v-dialog />.
const PREFIX = "_dynamic_modal_";
let nextId = 0;

export const modalState = reactive({
	containerReady: false,
	modals: [],
	dialog: { visible: false, params: {} },
});

function ensureContainer() {
	if (!document.getElementById("modals-container")) {
		const container = document.createElement("div");
		container.id = "modals-container";
		document.body.appendChild(container);
	}
	modalState.containerReady = true;
}

function show(component, props, options, events) {
	if (component === "dialog") {
		modalState.dialog.params = props || {};
		modalState.dialog.visible = true;
		return;
	}
	ensureContainer();
	const id = nextId++;
	modalState.modals.push({
		id,
		name: (options && options.name) || PREFIX + id,
		component: markRaw(component),
		props: props || {},
		options: options || {},
		events: events || {},
		visible: false,
	});
	nextTick(() => {
		const entry = modalState.modals.find((m) => m.id === id);
		if (entry) entry.visible = true;
	});
}

function hide(name) {
	if (name === "dialog") {
		modalState.dialog.visible = false;
		return;
	}
	const entry = modalState.modals.find((m) => m.name === name);
	if (entry) entry.visible = false;
}

export function removeModal(id) {
	const index = modalState.modals.findIndex((m) => m.id === id);
	if (index !== -1) modalState.modals.splice(index, 1);
}

export const modal = { show, hide };
