<template>
	<Transition name="overlay-fade">
		<div
			v-if="visibility.overlay"
			class="v--modal-overlay"
			:aria-expanded="visibility.overlay.toString()"
			:data-modal="name"
		>
			<div class="v--modal-background-click">
				<div class="v--modal-top-right">
					<slot name="top-right" />
				</div>
				<DialogRoot
					v-if="visibility.modal"
					:open="true"
					:modal="false"
					@update:open="onOpenChange"
				>
					<DialogContent
						ref="modal"
						:class="modalClass"
						:style="modalStyle"
						v-bind="hasDescription ? {} : { 'aria-describedby': undefined }"
						@open-auto-focus.prevent
						@close-auto-focus.prevent
						@escape-key-down="onDismiss"
						@pointer-down-outside="onDismiss"
						@focus-outside.prevent
					>
						<DialogTitle v-if="title" as-child>
							<VisuallyHidden>{{ title }}</VisuallyHidden>
						</DialogTitle>
						<slot />
					</DialogContent>
				</DialogRoot>
			</div>
		</div>
	</Transition>
</template>

<script>
	import { DialogContent, DialogRoot, DialogTitle, VisuallyHidden } from "reka-ui";
	import { modal } from "../../utils/modal";

	// Same size and position rules as vue-js-modal 1.3.33, which this replaces.
	// The modal box itself is not animated: the transitions the app used had no
	// CSS behind them, so only the overlay fade is kept.
	const inRange = (from, to, value) => (value < from ? from : value > to ? to : value);

	function parseSize(value) {
		if (value === "auto") return { type: "auto", value: 0 };
		if (typeof value === "number") return { type: "px", value };
		const match = /^(-?\d*\.?\d+)(px|%)?$/.exec(String(value).trim());
		return match ? { type: match[2] || "px", value: parseFloat(match[1]) } : { type: "px", value: 0 };
	}

	function windowWidthWithoutScrollbar() {
		const { innerWidth } = window;
		const { clientWidth } = document.documentElement;
		if (innerWidth && clientWidth) return Math.min(innerWidth, clientWidth);
		return clientWidth || innerWidth;
	}

	function blurActiveElement() {
		const active = document.activeElement;
		if (active && active.tagName !== "BODY" && active.blur) active.blur();
	}

	export default {
		name: "ModalWindow",
		components: { DialogRoot, DialogContent, DialogTitle, VisuallyHidden },
		props: {
			name: { type: String, required: true },
			// read by screen readers only, nothing visible changes
			title: { type: String, default: "" },
			// VDialog renders a DialogDescription, the content modals have none
			hasDescription: { type: Boolean, default: false },
			visible: { type: Boolean, default: false },
			delay: { type: Number, default: 0 },
			adaptive: { type: Boolean, default: false },
			clickToClose: { type: Boolean, default: true },
			classes: { type: [String, Array], default: "v--modal" },
			minWidth: { type: Number, default: 0 },
			minHeight: { type: Number, default: 0 },
			maxWidth: { type: Number, default: Number.MAX_SAFE_INTEGER },
			maxHeight: { type: Number, default: Number.MAX_SAFE_INTEGER },
			width: { type: [Number, String], default: 600 },
			height: { type: [Number, String], default: 300 },
			pivotX: { type: Number, default: 0.5 },
			pivotY: { type: Number, default: 0.5 },
		},
		emits: ["before-open", "before-close", "opened", "closed"],
		data() {
			const width = parseSize(this.width);
			const height = parseSize(this.height);
			return {
				isOpen: false,
				visibility: { modal: false, overlay: false },
				size: {
					width: width.value,
					widthType: width.type,
					height: height.value,
					heightType: height.type,
					renderedHeight: 0,
				},
				viewport: { width: 0, height: 0 },
			};
		},
		computed: {
			isAutoHeight() {
				return this.size.heightType === "auto";
			},
			trueModalWidth() {
				const { viewport, size, adaptive, minWidth, maxWidth } = this;
				const value = size.widthType === "%" ? (viewport.width / 100) * size.width : size.width;
				const max = Math.max(minWidth, Math.min(viewport.width, maxWidth));
				return adaptive ? inRange(minWidth, max, value) : value;
			},
			trueModalHeight() {
				const { viewport, size, adaptive, minHeight, maxHeight } = this;
				const value = size.heightType === "%" ? (viewport.height / 100) * size.height : size.height;
				if (this.isAutoHeight) return size.renderedHeight;
				const max = Math.max(minHeight, Math.min(viewport.height, maxHeight));
				return adaptive ? inRange(minHeight, max, value) : value;
			},
			position() {
				const maxLeft = this.viewport.width - this.trueModalWidth;
				const maxTop = this.viewport.height - this.trueModalHeight;
				return {
					left: parseInt(inRange(0, maxLeft, this.pivotX * maxLeft)),
					top: parseInt(inRange(0, maxTop, this.pivotY * maxTop)),
				};
			},
			modalClass() {
				return ["v--modal-box", this.classes];
			},
			modalStyle() {
				return {
					top: this.position.top + "px",
					left: this.position.left + "px",
					width: this.trueModalWidth + "px",
					height: this.isAutoHeight ? "auto" : this.trueModalHeight + "px",
				};
			},
		},
		watch: {
			visible: {
				handler(value) {
					this.toggle(value);
				},
				immediate: true,
			},
		},
		beforeMount() {
			// kept off the reactive data, they never need to be watched
			this.observer = null;
			this.timers = [];
			window.addEventListener("resize", this.onWindowResize);
			this.onWindowResize();
			if (this.isAutoHeight) {
				// vue-js-modal used a MutationObserver here, a ResizeObserver also
				// catches size changes that do not touch the DOM, like late fonts
				this.observer = new ResizeObserver(() => this.updateRenderedHeight());
			}
		},
		beforeUnmount() {
			window.removeEventListener("resize", this.onWindowResize);
			if (this.observer) this.observer.disconnect();
			this.timers.forEach(clearTimeout);
		},
		methods: {
			onWindowResize() {
				this.viewport.width = windowWidthWithoutScrollbar();
				this.viewport.height = window.innerHeight;
			},
			toggle(nextState) {
				if (this.isOpen === nextState) return;
				if (nextState) blurActiveElement();
				this.$emit(nextState ? "before-open" : "before-close", { name: this.name, state: nextState });
				this.isOpen = nextState;
				if (nextState) {
					this.visibility.overlay = true;
					this.timers.push(
						setTimeout(() => {
							this.visibility.modal = true;
							this.$nextTick(() => this.afterToggle(true));
						}, this.delay)
					);
				} else {
					this.visibility.modal = false;
					this.timers.push(
						setTimeout(() => {
							this.visibility.overlay = false;
							this.$nextTick(() => this.afterToggle(false));
						}, this.delay)
					);
				}
			},
			afterToggle(state) {
				if (this.observer) {
					if (state && this.modalElement()) {
						this.updateRenderedHeight();
						this.observer.observe(this.modalElement());
					} else {
						this.observer.disconnect();
					}
				}
				this.$emit(state ? "opened" : "closed", { name: this.name, state });
			},
			modalElement() {
				const content = this.$refs.modal;
				return content ? content.$el : null;
			},
			updateRenderedHeight() {
				const el = this.modalElement();
				if (el) this.size.renderedHeight = el.getBoundingClientRect().height;
			},
			onOpenChange(open) {
				if (!open && this.clickToClose) modal.hide(this.name);
			},
			onDismiss(event) {
				// Escape and a click on the background close the modal, like before.
				// Focus moving out (the Copy button focuses a hidden textarea) does not.
				if (!this.clickToClose) event.preventDefault();
			},
		},
	};
</script>
