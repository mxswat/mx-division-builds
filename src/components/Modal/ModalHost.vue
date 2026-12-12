<template>
	<Teleport v-if="state.containerReady" to="#modals-container">
		<ModalWindow
			v-for="entry in state.modals"
			:key="entry.id"
			:name="entry.name"
			:visible="entry.visible"
			v-bind="entry.options"
			@before-open="callEvent(entry, 'before-open', $event)"
			@before-close="callEvent(entry, 'before-close', $event)"
			@opened="callEvent(entry, 'opened', $event)"
			@closed="onClosed(entry, $event)"
		>
			<component
				:is="entry.component"
				v-bind="entry.props"
				@close="hide(entry.name)"
			/>
		</ModalWindow>
	</Teleport>
</template>

<script>
	import ModalWindow from "./ModalWindow.vue";
	import { modal, modalState, removeModal } from "../../utils/modal";

	// Renders the modals opened with modal.show(component, ...), like the
	// modals container of vue-js-modal did, inside a div appended to the body.
	export default {
		name: "ModalHost",
		components: { ModalWindow },
		data() {
			return { state: modalState };
		},
		methods: {
			hide(name) {
				modal.hide(name);
			},
			callEvent(entry, name, event) {
				const handler = entry.events[name];
				if (typeof handler === "function") handler(event);
			},
			onClosed(entry, event) {
				this.callEvent(entry, "closed", event);
				removeModal(entry.id);
			},
		},
	};
</script>
