<template>
	<ModalWindow
		name="dialog"
		height="auto"
		:classes="['v--modal', 'vue-dialog', params.class]"
		:width="width"
		:pivot-y="0.3"
		:adaptive="true"
		:click-to-close="clickToClose"
		:visible="state.dialog.visible"
		:has-description="true"
		@before-open="beforeOpened"
		@before-close="beforeClosed"
	>
		<div class="dialog-content">
			<DialogTitle v-if="params.title" as-child>
				<div class="dialog-c-title" v-html="params.title || ''"></div>
			</DialogTitle>
			<component
				v-if="params.component"
				v-bind="params.props"
				:is="params.component"
			></component>
			<DialogDescription v-else as-child>
				<div class="dialog-c-text" v-html="params.text || ''"></div>
			</DialogDescription>
		</div>
		<div class="vue-dialog-buttons" v-if="buttons">
			<button
				v-for="(button, i) in buttons"
				:class="button.class || 'vue-dialog-button'"
				type="button"
				:style="buttonStyle"
				:key="i"
				v-html="button.title"
				@click.stop="click(i, $event)"
			></button>
		</div>
		<div v-else class="vue-dialog-buttons-none"></div>
	</ModalWindow>
</template>

<script>
	import { DialogDescription, DialogTitle } from "reka-ui";
	import ModalWindow from "./ModalWindow.vue";
	import { modal, modalState } from "../../utils/modal";

	// The shared dialog opened with modal.show("dialog", params), same markup
	// and behavior as the dialog of vue-js-modal 1.3.33.
	export default {
		name: "VDialog",
		components: { ModalWindow, DialogTitle, DialogDescription },
		props: {
			width: { type: [Number, String], default: 400 },
			clickToClose: { type: Boolean, default: true },
		},
		data() {
			return {
				state: modalState,
				params: {},
				defaultButtons: [{ title: "CLOSE" }],
			};
		},
		computed: {
			buttons() {
				return this.params.buttons || this.defaultButtons;
			},
			buttonStyle() {
				return { flex: `1 1 ${100 / this.buttons.length}%` };
			},
		},
		methods: {
			beforeOpened() {
				window.addEventListener("keyup", this.onKeyUp);
				this.params = this.state.dialog.params || {};
			},
			beforeClosed() {
				window.removeEventListener("keyup", this.onKeyUp);
				this.params = {};
			},
			click(i, event, source = "click") {
				const button = this.buttons[i];
				if (button && typeof button.handler === "function") {
					button.handler(i, event, { source });
				} else {
					modal.hide("dialog");
				}
			},
			onKeyUp(event) {
				if (event.key === "Enter" && this.buttons.length > 0) {
					const buttonIndex =
						this.buttons.length === 1 ? 0 : this.buttons.findIndex((button) => button.default);
					if (buttonIndex !== -1) this.click(buttonIndex, event, "keypress");
				}
			},
		},
	};
</script>
