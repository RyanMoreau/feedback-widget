import { feedbackContextSchema as e, feedbackErrorSchema as t, feedbackPinSchema as n, feedbackResponseSchema as r, feedbackSubmissionSchema as i, normalizeFeedbackSubmission as a } from "./schema.js";
import { LitElement as o, css as s, html as c, nothing as l } from "lit";
import { property as u, state as d } from "lit/decorators.js";
import { toCanvas as f } from "html-to-image";
//#region src/widget/annotation-geometry.ts
function p(e) {
	return {
		x: e.x + e.width - 16 / 2,
		y: e.y + e.height - 16 / 2,
		width: 16,
		height: 16
	};
}
function m(e, t) {
	return e.x >= t.x && e.x <= t.x + t.width && e.y >= t.y && e.y <= t.y + t.height;
}
function h(e, t) {
	return [...e].reverse().find((e) => m(t, e)) ?? null;
}
function g(e, t) {
	return [...e].reverse().find((e) => {
		let n = e.x / 100 * window.innerWidth, r = e.y / 100 * window.innerHeight;
		return Math.hypot(t.x - n, t.y - r) <= 18;
	}) ?? null;
}
function _(e, t, n) {
	let r = n.x - t.x, i = n.y - t.y;
	if (r === 0 && i === 0) return Math.hypot(e.x - t.x, e.y - t.y);
	let a = Math.max(0, Math.min(1, ((e.x - t.x) * r + (e.y - t.y) * i) / (r * r + i * i))), o = {
		x: t.x + a * r,
		y: t.y + a * i
	};
	return Math.hypot(e.x - o.x, e.y - o.y);
}
function v(e, t) {
	return [...e].reverse().find((e) => {
		for (let n = 1; n < e.points.length; n += 1) if (_(t, e.points[n - 1], e.points[n]) <= 8) return !0;
		return !1;
	}) ?? null;
}
//#endregion
//#region src/widget/overlay-renderer.ts
function y(e, t, n, r) {
	e.fillStyle = `${r}33`, e.fillRect(t.x, t.y, t.width, t.height), e.strokeStyle = r, e.lineWidth = n ? 3 : 2, e.setLineDash([8, 4]), e.strokeRect(t.x, t.y, t.width, t.height), e.setLineDash([]), n && (e.fillStyle = "#ffffff", e.fillRect(t.x + t.width - 10 / 2, t.y + t.height - 10 / 2, 10, 10), e.strokeStyle = r, e.lineWidth = 2, e.strokeRect(t.x + t.width - 10 / 2, t.y + t.height - 10 / 2, 10, 10));
}
function b(e, t, n, r) {
	if (!(t.length < 2)) {
		e.strokeStyle = r, e.lineWidth = n ? 6 : 4, e.lineCap = "round", e.lineJoin = "round", e.beginPath(), e.moveTo(t[0].x, t[0].y);
		for (let n of t.slice(1)) e.lineTo(n.x, n.y);
		e.stroke();
	}
}
function x(e, t, n, r) {
	t.forEach((t, i) => {
		let a = t.x / 100 * window.innerWidth, o = t.y / 100 * window.innerHeight;
		t.id === n && (e.strokeStyle = "#ffffff", e.lineWidth = 3, e.beginPath(), e.arc(a, o, 20, 0, Math.PI * 2), e.stroke()), e.fillStyle = r, e.beginPath(), e.arc(a, o, 16, 0, Math.PI * 2), e.fill(), e.fillStyle = "#ffffff", e.font = "bold 12px sans-serif", e.textAlign = "center", e.textBaseline = "middle", e.fillText(String(i + 1), a, o);
	});
}
function S(e, t) {
	e.clearRect(0, 0, window.innerWidth, window.innerHeight);
	for (let n of t.highlights) y(e, n, n.id === t.selectedHighlightId, t.accentColor);
	t.previewHighlight && y(e, t.previewHighlight, !1, t.accentColor);
	for (let n of t.strokes) b(e, n.points, n.id === t.selectedStrokeId, t.accentColor);
	t.activeStrokePoints.length > 1 && b(e, t.activeStrokePoints, !1, t.accentColor), x(e, t.pins, t.selectedPinId, t.accentColor);
}
//#endregion
//#region src/widget/annotation-controller.ts
var C = class {
	constructor(e) {
		this.host = e, this.tool = "highlight", this.pins = [], this.hasAnnotations = !1, this.canUndo = !1, this.selectedPinId = null, this.overlayCanvas = null, this.overlayRatio = 1, this.drawing = !1, this.highlights = [], this.strokes = [], this.history = [], this.selectedHighlightId = null, this.selectedStrokeId = null, this.dragMode = "idle", this.dragAnchor = null, this.activeStrokePoints = [], this.previewHighlight = null, this.undo = () => {
			let e = this.history.pop();
			e && (e.kind === "highlight" ? (this.highlights = this.highlights.filter((t) => t.id !== e.id), this.selectedHighlightId === e.id && (this.selectedHighlightId = null)) : e.kind === "stroke" ? (this.strokes = this.strokes.filter((t) => t.id !== e.id), this.selectedStrokeId === e.id && (this.selectedStrokeId = null)) : (this.pins = this.pins.filter((t) => t.id !== e.id), this.selectedPinId === e.id && (this.selectedPinId = null)), this.syncAnnotationState(), this.redrawOverlay());
		}, this.clear = () => {
			this.highlights = [], this.strokes = [], this.pins = [], this.history = [], this.clearSelection(), this.previewHighlight = null, this.activeStrokePoints = [], this.dragMode = "idle", this.syncAnnotationState(), this.redrawOverlay();
		}, this.onWindowKeyDown = (e) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
				e.preventDefault(), this.undo(), this.updateOverlayCursor();
				return;
			}
			if (e.key === "h" || e.key === "H") {
				e.preventDefault(), this.setTool("highlight");
				return;
			}
			if (e.key === "d" || e.key === "D") {
				e.preventDefault(), this.setTool("draw");
				return;
			}
			if (e.key === "p" || e.key === "P") {
				e.preventDefault(), this.setTool("pin");
				return;
			}
			if (e.key === "Enter" && !e.shiftKey) {
				e.preventDefault(), this.host.finishAnnotating();
				return;
			}
			if (e.key === "Escape") {
				if (this.selectedHighlightId) {
					this.highlights = this.highlights.filter((e) => e.id !== this.selectedHighlightId), this.history = this.history.filter((e) => !(e.kind === "highlight" && e.id === this.selectedHighlightId)), this.selectedHighlightId = null, this.syncAnnotationState(), this.redrawOverlay(), this.updateOverlayCursor(), e.preventDefault();
					return;
				}
				if (this.selectedStrokeId) {
					this.strokes = this.strokes.filter((e) => e.id !== this.selectedStrokeId), this.history = this.history.filter((e) => !(e.kind === "stroke" && e.id === this.selectedStrokeId)), this.selectedStrokeId = null, this.syncAnnotationState(), this.redrawOverlay(), this.updateOverlayCursor(), e.preventDefault();
					return;
				}
				if (this.selectedPinId) {
					this.pins = this.pins.filter((e) => e.id !== this.selectedPinId), this.history = this.history.filter((e) => !(e.kind === "pin" && e.id === this.selectedPinId)), this.selectedPinId = null, this.syncAnnotationState(), this.redrawOverlay(), this.updateOverlayCursor(), e.preventDefault();
					return;
				}
				this.previewHighlight && (this.previewHighlight = null, this.dragMode = "idle", this.drawing = !1, this.redrawOverlay(), this.updateOverlayCursor(), e.preventDefault());
			}
		}, this.onOverlayDown = (e) => {
			e.preventDefault();
			let t = this.getOverlayPoint(e);
			if (this.tool === "pin") {
				let e = g(this.pins, t);
				if (e) {
					this.clearSelection(), this.selectedPinId = e.id, this.dragMode = "move-pin", this.drawing = !0, this.redrawOverlay();
					return;
				}
				this.addOverlayPin(t);
				return;
			}
			if (this.drawing = !0, this.tool === "draw") {
				let e = v(this.strokes, t);
				if (e) {
					this.clearSelection(), this.selectedStrokeId = e.id, this.dragMode = "move-stroke", this.dragAnchor = t, this.redrawOverlay();
					return;
				}
				this.clearSelection(), this.dragMode = "draw-stroke", this.activeStrokePoints = [t], this.redrawOverlay();
				return;
			}
			let n = this.selectedHighlight;
			if (n && m(t, p(n))) {
				this.dragMode = "resize-highlight", this.drawing = !0;
				return;
			}
			let r = h(this.highlights, t);
			if (r) {
				this.clearSelection(), this.selectedHighlightId = r.id, this.dragMode = "move-highlight", this.dragAnchor = {
					x: t.x - r.x,
					y: t.y - r.y
				}, this.redrawOverlay();
				return;
			}
			this.clearSelection(), this.dragMode = "create-highlight", this.previewHighlight = {
				id: crypto.randomUUID(),
				x: t.x,
				y: t.y,
				width: 0,
				height: 0
			}, this.redrawOverlay();
		}, this.onOverlayMove = (e) => {
			if (!this.overlayCanvas) return;
			let t = this.getOverlayPoint(e);
			if (this.updateOverlayCursor(t), this.drawing) {
				if (e.preventDefault(), this.dragMode === "draw-stroke") {
					this.activeStrokePoints = [...this.activeStrokePoints, t], this.redrawOverlay();
					return;
				}
				if (this.dragMode === "move-stroke" && this.selectedStroke && this.dragAnchor) {
					let e = t.x - this.dragAnchor.x, n = t.y - this.dragAnchor.y;
					this.strokes = this.strokes.map((t) => t.id === this.selectedStrokeId ? {
						...t,
						points: t.points.map((t) => ({
							x: Math.max(0, Math.min(window.innerWidth, t.x + e)),
							y: Math.max(0, Math.min(window.innerHeight, t.y + n))
						}))
					} : t), this.dragAnchor = t, this.redrawOverlay();
					return;
				}
				if (this.dragMode === "move-pin" && this.selectedPinId) {
					this.pins = this.pins.map((e) => e.id === this.selectedPinId ? {
						...e,
						x: Math.max(0, Math.min(100, t.x / window.innerWidth * 100)),
						y: Math.max(0, Math.min(100, t.y / window.innerHeight * 100))
					} : e), this.redrawOverlay();
					return;
				}
				if (this.dragMode === "create-highlight" && this.previewHighlight) {
					let e = this.previewHighlight.x, n = this.previewHighlight.y;
					this.previewHighlight = {
						...this.previewHighlight,
						x: Math.min(e, t.x),
						y: Math.min(n, t.y),
						width: Math.abs(t.x - e),
						height: Math.abs(t.y - n)
					}, this.redrawOverlay();
					return;
				}
				if (this.dragMode === "move-highlight" && this.selectedHighlight && this.dragAnchor) {
					let e = Math.max(0, Math.min(window.innerWidth - this.selectedHighlight.width, t.x - this.dragAnchor.x)), n = Math.max(0, Math.min(window.innerHeight - this.selectedHighlight.height, t.y - this.dragAnchor.y));
					this.highlights = this.highlights.map((t) => t.id === this.selectedHighlightId ? {
						...t,
						x: e,
						y: n
					} : t), this.redrawOverlay();
					return;
				}
				if (this.dragMode === "resize-highlight" && this.selectedHighlight) {
					let e = Math.max(12, t.x - this.selectedHighlight.x), n = Math.max(12, t.y - this.selectedHighlight.y);
					this.highlights = this.highlights.map((t) => t.id === this.selectedHighlightId ? {
						...t,
						width: e,
						height: n
					} : t), this.redrawOverlay();
				}
			}
		}, this.onOverlayUp = () => {
			if (this.drawing = !1, this.dragMode === "draw-stroke" && this.activeStrokePoints.length > 1) {
				let e = crypto.randomUUID();
				this.strokes = [...this.strokes, {
					id: e,
					points: [...this.activeStrokePoints]
				}], this.history.push({
					kind: "stroke",
					id: e
				});
			}
			this.dragMode === "create-highlight" && this.previewHighlight && (this.previewHighlight.width >= 12 && this.previewHighlight.height >= 12 && (this.highlights = [...this.highlights, this.previewHighlight], this.selectedHighlightId = this.previewHighlight.id, this.history.push({
				kind: "highlight",
				id: this.previewHighlight.id
			})), this.previewHighlight = null), this.dragMode = "idle", this.dragAnchor = null, this.activeStrokePoints = [], this.syncAnnotationState(), this.redrawOverlay(), this.updateOverlayCursor();
		};
	}
	getOverlayCanvas() {
		return this.overlayCanvas;
	}
	get accentColor() {
		return this.host.accentColorValue;
	}
	get selectedHighlight() {
		return this.highlights.find((e) => e.id === this.selectedHighlightId) ?? null;
	}
	get selectedStroke() {
		return this.strokes.find((e) => e.id === this.selectedStrokeId) ?? null;
	}
	start() {
		this.createOverlay(), window.addEventListener("keydown", this.onWindowKeyDown);
	}
	stop() {
		window.removeEventListener("keydown", this.onWindowKeyDown), this.removeOverlay();
	}
	reset() {
		this.tool = "highlight", this.pins = [], this.hasAnnotations = !1, this.canUndo = !1, this.selectedPinId = null, this.highlights = [], this.strokes = [], this.history = [], this.selectedHighlightId = null, this.selectedStrokeId = null, this.dragMode = "idle", this.dragAnchor = null, this.activeStrokePoints = [], this.previewHighlight = null, this.drawing = !1;
	}
	clearSelection() {
		this.selectedHighlightId = null, this.selectedStrokeId = null, this.selectedPinId = null;
	}
	syncAnnotationState() {
		this.hasAnnotations = !!(this.highlights.length || this.strokes.length || this.pins.length), this.canUndo = this.history.length > 0, this.host.requestUpdate();
	}
	getOverlayContext() {
		return this.overlayCanvas?.getContext("2d") ?? null;
	}
	redrawOverlay() {
		if (!this.overlayCanvas) return;
		let e = this.getOverlayContext();
		e && S(e, {
			highlights: this.highlights,
			previewHighlight: this.previewHighlight,
			strokes: this.strokes,
			activeStrokePoints: this.activeStrokePoints,
			pins: this.pins,
			selectedHighlightId: this.selectedHighlightId,
			selectedStrokeId: this.selectedStrokeId,
			selectedPinId: this.selectedPinId,
			accentColor: this.accentColor
		});
	}
	updateOverlayCursor(e) {
		if (!this.overlayCanvas) return;
		if (!e) {
			this.overlayCanvas.style.cursor = this.tool === "pin" ? "copy" : "crosshair";
			return;
		}
		if (this.tool === "draw") {
			this.overlayCanvas.style.cursor = v(this.strokes, e) ? "move" : "crosshair";
			return;
		}
		if (this.tool === "pin") {
			this.overlayCanvas.style.cursor = g(this.pins, e) ? "move" : "copy";
			return;
		}
		let t = this.selectedHighlight;
		if (t && m(e, p(t))) {
			this.overlayCanvas.style.cursor = "nwse-resize";
			return;
		}
		if (h(this.highlights, e)) {
			this.overlayCanvas.style.cursor = "move";
			return;
		}
		this.overlayCanvas.style.cursor = "crosshair";
	}
	setTool(e) {
		this.tool = e, this.clearSelection(), this.previewHighlight = null, this.redrawOverlay(), this.updateOverlayCursor(), this.host.requestUpdate();
	}
	updatePinNote(e, t) {
		this.pins = this.pins.map((n, r) => r === e ? {
			...n,
			note: t
		} : n), this.host.requestUpdate();
	}
	removePin(e) {
		let t = this.pins[e];
		t && (this.pins = this.pins.filter((t, n) => n !== e), this.history = this.history.filter((e) => !(e.kind === "pin" && e.id === t.id)), this.selectedPinId === t.id && (this.selectedPinId = null), this.syncAnnotationState(), this.redrawOverlay());
	}
	createOverlay() {
		this.removeOverlay();
		let e = document.createElement("canvas"), t = window.devicePixelRatio || 1;
		this.overlayRatio = t, e.width = window.innerWidth * t, e.height = window.innerHeight * t, e.style.cssText = "position:fixed;inset:0;z-index:10001;width:100vw;height:100vh;cursor:crosshair;touch-action:none;";
		let n = e.getContext("2d");
		n && (n.scale(t, t), e.addEventListener("mousedown", this.onOverlayDown), e.addEventListener("mousemove", this.onOverlayMove), e.addEventListener("mouseup", this.onOverlayUp), e.addEventListener("mouseleave", this.onOverlayUp), e.addEventListener("touchstart", this.onOverlayDown, { passive: !1 }), e.addEventListener("touchmove", this.onOverlayMove, { passive: !1 }), e.addEventListener("touchend", this.onOverlayUp), document.body.appendChild(e), this.overlayCanvas = e, this.redrawOverlay(), this.updateOverlayCursor());
	}
	removeOverlay() {
		this.overlayCanvas &&= (this.overlayCanvas.remove(), null);
	}
	getOverlayPoint(e) {
		return {
			x: "touches" in e ? e.touches[0]?.clientX ?? 0 : e.clientX,
			y: "touches" in e ? e.touches[0]?.clientY ?? 0 : e.clientY
		};
	}
	addOverlayPin(e) {
		let t = crypto.randomUUID();
		this.pins = [...this.pins, {
			id: t,
			x: e.x / window.innerWidth * 100,
			y: e.y / window.innerHeight * 100,
			note: ""
		}], this.clearSelection(), this.selectedPinId = t, this.history.push({
			kind: "pin",
			id: t
		}), this.syncAnnotationState(), this.redrawOverlay(), this.updateOverlayCursor(e);
	}
};
//#endregion
//#region src/widget/feedback-payload.ts
function w(e) {
	return {
		message: e.message.trim(),
		rating: e.rating,
		category: e.category,
		version: e.version || void 0,
		project: e.project || void 0,
		screenshot: e.screenshot,
		pins: e.pins,
		metadata: e.metadata,
		context: {
			url: window.location.href,
			referrer: document.referrer || null,
			viewport: `${window.innerWidth}x${window.innerHeight}`,
			device: /Mobi|Android/i.test(navigator.userAgent) ? "mobile" : "desktop",
			userAgent: navigator.userAgent,
			language: navigator.language,
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		}
	};
}
//#endregion
//#region src/widget/screenshot.ts
var T = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
async function E({ hostElement: e, overlayCanvas: t, hasAnnotations: n, captureFonts: r = !1, pixelRatio: i = 1 }) {
	r && await document.fonts?.ready;
	let a = null;
	if (t && n) {
		let e = t.toDataURL("image/png");
		a = await new Promise((t) => {
			let n = new Image();
			n.onload = () => t(n), n.onerror = () => t(null), n.src = e;
		});
	}
	t && (t.style.display = "none");
	let o = await f(document.documentElement, {
		pixelRatio: i,
		width: window.innerWidth,
		height: window.innerHeight,
		style: {
			transform: `translate(${-window.scrollX}px, ${-window.scrollY}px)`,
			transformOrigin: "top left"
		},
		filter: (n) => {
			if (!(n instanceof Element)) return !0;
			if (n === e || e.contains(n) || n === t) return !1;
			let r = n.tagName;
			return !(r === "VIDEO" || r === "IFRAME" || r === "CANVAS" || r === "OBJECT");
		},
		imagePlaceholder: T,
		skipFonts: !r
	}), s = o.getContext("2d");
	if (!s) throw Error("Unable to create viewport canvas");
	return a && s.drawImage(a, 0, 0, o.width, o.height), o.toDataURL("image/jpeg", .82);
}
//#endregion
//#region src/widget/styles.ts
var D = s`
  :host {
    --feedback-accent: #295f49;
    --feedback-accent-soft: #dff3df;
    --feedback-accent-contrast: #ffffff;
    --feedback-launcher-bg: radial-gradient(circle at 30% 30%, #f7ffe6 0%, #b9e5be 32%, #63afc7 62%, #87c691 100%);
    --feedback-launcher-size: 78px;
    --feedback-launcher-image-size: 50%;
    --feedback-border: rgba(28, 58, 46, 0.12);
    --feedback-shadow: 0 24px 60px rgba(18, 38, 30, 0.22);
    --feedback-text: #163126;
    --feedback-muted: #5e766d;
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 9998;
    font-family: "Avenir Next", "Segoe UI", sans-serif;
  }

  :host([position='bottom-left']) {
    right: auto;
    left: 24px;
  }

  * {
    box-sizing: border-box;
  }

  button,
  input,
  textarea {
    font: inherit;
  }

  .launcher {
    width: var(--feedback-launcher-size);
    height: var(--feedback-launcher-size);
    padding: 0;
    border: 0;
    border-radius: 999px;
    overflow: hidden;
    cursor: pointer;
    box-shadow: 0 18px 42px rgba(34, 68, 54, 0.28);
    background: var(--feedback-launcher-bg);
    transition: transform 180ms ease, box-shadow 180ms ease;
  }

  .launcher[disabled] {
    cursor: not-allowed;
    opacity: 0.55;
    box-shadow: 0 10px 24px rgba(34, 68, 54, 0.14);
  }

  .launcher:hover {
    transform: translateY(-2px) scale(1.03);
    box-shadow: 0 22px 52px rgba(34, 68, 54, 0.34);
  }

  .launcher:active {
    transform: scale(0.97);
  }

  .launcher img {
    width: var(--feedback-launcher-image-size);
    height: var(--feedback-launcher-image-size);
    display: block;
    object-fit: contain;
    margin: auto;
  }

  :host([size='sm']) {
    --feedback-launcher-size: 64px;
    --feedback-launcher-image-size: 46%;
  }

  :host([size='md']) {
    --feedback-launcher-size: 78px;
    --feedback-launcher-image-size: 50%;
  }

  :host([size='lg']) {
    --feedback-launcher-size: 92px;
    --feedback-launcher-image-size: 54%;
  }

  .tooltip {
    position: absolute;
    top: 50%;
    right: calc(var(--feedback-launcher-size) + 16px);
    padding: 10px 14px;
    border-radius: 999px;
    white-space: nowrap;
    background: rgba(17, 35, 27, 0.92);
    color: white;
    font-size: 13px;
    opacity: 0;
    transform: translateY(calc(-50% + 4px));
    pointer-events: none;
    transition: opacity 180ms ease, transform 180ms ease;
  }

  :host([position='bottom-left']) .tooltip {
    right: auto;
    left: calc(var(--feedback-launcher-size) + 16px);
  }

  :host(:hover) .tooltip {
    opacity: 1;
    transform: translateY(-50%);
  }

  .annotate-bar {
    position: fixed;
    left: 50%;
    bottom: 24px;
    transform: translateX(-50%);
    z-index: 10002;
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 12px;
    border-radius: 18px;
    background: rgba(255, 255, 255, 0.95);
    border: 1px solid var(--feedback-border);
    box-shadow: var(--feedback-shadow);
    backdrop-filter: blur(16px);
  }

  .tool,
  .secondary,
  .primary,
  .chip {
    border-radius: 12px;
    border: 1px solid var(--feedback-border);
    background: white;
    color: var(--feedback-text);
    cursor: pointer;
    transition: border-color 160ms ease, background 160ms ease, transform 160ms ease;
  }

  .tool,
  .secondary,
  .primary {
    padding: 10px 14px;
  }

  .button-content {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 22px;
    height: 22px;
    padding: 0 6px;
    border-radius: 8px;
    border: 1px solid color-mix(in srgb, var(--feedback-text) 12%, white);
    background: color-mix(in srgb, white 88%, var(--feedback-text));
    color: var(--feedback-muted);
    font-size: 11px;
    line-height: 1;
    letter-spacing: 0.01em;
  }

  .tool.active,
  .chip.active {
    background: var(--feedback-accent-soft);
    border-color: rgba(41, 95, 73, 0.35);
    color: var(--feedback-accent);
  }

  .primary {
    background: var(--feedback-accent);
    color: var(--feedback-accent-contrast);
    border-color: var(--feedback-accent);
  }

  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: rgba(11, 18, 16, 0.36);
    opacity: 0;
    pointer-events: none;
    transition: opacity 180ms ease;
    backdrop-filter: blur(4px);
  }

  .backdrop.open {
    opacity: 1;
    pointer-events: auto;
  }

  .modal {
    position: fixed;
    right: 24px;
    bottom: 132px;
    width: min(440px, calc(100vw - 24px));
    max-height: min(85vh, 820px);
    overflow: auto;
    z-index: 10000;
    border-radius: 26px;
    border: 1px solid var(--feedback-border);
    background: rgba(252, 252, 249, 0.96);
    color: var(--feedback-text);
    box-shadow: var(--feedback-shadow);
    backdrop-filter: blur(20px);
    transform: translateY(10px) scale(0.97);
    opacity: 0;
    pointer-events: none;
    transition: transform 180ms ease, opacity 180ms ease;
  }

  :host([position='bottom-left']) .modal {
    right: auto;
    left: 24px;
  }

  .modal.open {
    transform: translateY(0) scale(1);
    opacity: 1;
    pointer-events: auto;
  }

  .modal > * {
    position: relative;
    z-index: 1;
  }

  .section {
    padding: 22px 22px 0;
  }

  .section:last-child {
    padding-bottom: 22px;
  }

  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  h2,
  h3,
  p {
    margin: 0;
  }

  h2 {
    font-size: 1.25rem;
  }

  .muted {
    color: var(--feedback-muted);
    line-height: 1.6;
    margin-top: 8px;
  }

  .close {
    width: 36px;
    height: 36px;
    border-radius: 999px;
    border: 1px solid var(--feedback-border);
    background: white;
    cursor: pointer;
  }

  .preview {
    margin-top: 16px;
    border-radius: 18px;
    overflow: hidden;
    border: 1px solid var(--feedback-border);
    background: white;
  }

  .preview img {
    display: block;
    width: 100%;
    height: auto;
  }

  .chips,
  .rating {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 12px;
  }

  .chip {
    padding: 10px 12px;
    position: relative;
    z-index: 2;
  }

  .rating button {
    width: 44px;
    height: 44px;
    border-radius: 14px;
    border: 1px solid var(--feedback-border);
    background: white;
    cursor: pointer;
    position: relative;
    z-index: 2;
    transition: transform 160ms ease, border-color 160ms ease, background 160ms ease, box-shadow 160ms ease;
  }

  .rating button:hover {
    transform: translateY(-1px);
    border-color: color-mix(in srgb, var(--feedback-accent) 35%, white);
  }

  .rating button.active {
    background: var(--feedback-accent-soft);
    border-color: var(--feedback-accent);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--feedback-accent) 18%, transparent);
  }

  label {
    display: block;
    margin: 18px 0 8px;
    font-size: 14px;
    color: var(--feedback-muted);
  }

  textarea,
  input[type='text'] {
    width: 100%;
    border: 1px solid var(--feedback-border);
    border-radius: 16px;
    background: white;
    color: var(--feedback-text);
    padding: 14px 16px;
  }

  textarea {
    min-height: 132px;
    resize: vertical;
  }

  .pins {
    display: grid;
    gap: 10px;
    margin-top: 14px;
  }

  .pin-note {
    display: grid;
    grid-template-columns: 28px 1fr auto;
    gap: 10px;
    align-items: center;
    padding: 8px;
    border-radius: 16px;
    border: 1px solid transparent;
    transition: border-color 160ms ease, background 160ms ease;
  }

  .pin-note.selected {
    background: color-mix(in srgb, var(--feedback-accent) 6%, white);
    border-color: color-mix(in srgb, var(--feedback-accent) 18%, white);
  }

  .pin-badge {
    width: 28px;
    height: 28px;
    border-radius: 999px;
    display: grid;
    place-items: center;
    background: var(--feedback-accent);
    color: var(--feedback-accent-contrast);
    font-size: 12px;
    font-weight: 700;
  }

  .rating-hint {
    margin-top: 6px;
    color: #6b6b6b;
    font-size: 13px;
  }

  .primary[disabled] {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .error {
    margin-top: 14px;
    padding: 12px 14px;
    border-radius: 14px;
    background: #fff0ef;
    color: #8d2b22;
    font-size: 14px;
  }

  .success {
    padding: 28px 22px 22px;
    text-align: center;
  }

  .success h3 {
    font-size: 1.35rem;
    margin-bottom: 10px;
  }

  .footer {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    padding: 22px;
  }

  @media (max-width: 720px) {
    :host {
      right: 16px;
      bottom: 16px;
    }

    :host([position='bottom-left']) {
      left: 16px;
    }

    .launcher {
      width: calc(var(--feedback-launcher-size) - 10px);
      height: calc(var(--feedback-launcher-size) - 10px);
    }

    .modal {
      right: 12px;
      left: 12px;
      bottom: 108px;
      width: auto;
    }

    :host([position='bottom-left']) .modal {
      right: 12px;
      left: 12px;
    }

    .annotate-bar {
      width: calc(100vw - 20px);
      flex-wrap: wrap;
      justify-content: center;
    }

    kbd {
      display: none;
    }
  }
`, O = [
	{
		value: 1,
		emoji: "😠"
	},
	{
		value: 2,
		emoji: "🙁"
	},
	{
		value: 3,
		emoji: "😐"
	},
	{
		value: 4,
		emoji: "🙂"
	},
	{
		value: 5,
		emoji: "😍"
	}
];
function k(e) {
	return c`
    ${e.phase === "annotate" ? l : c`
          <button
            class="launcher"
            ?disabled=${e.disabled}
            @click=${e.phase === "idle" ? e.onStartAnnotating : void 0}
            aria-label="Send feedback"
          >
            ${e.triggerImage ? c`<img src=${e.triggerImage} alt="Feedback trigger" />` : c`<span>FB</span>`}
          </button>
          ${e.phase === "idle" ? c`<div class="tooltip">Capture feedback</div>` : l}
        `}

    ${e.phase === "annotate" ? c`
          <div class="annotate-bar">
            <button type="button" class="tool ${e.tool === "highlight" ? "active" : ""}" @click=${() => e.onSetTool("highlight")}>
              <span class="button-content">Highlight <kbd>H</kbd></span>
            </button>
            <button type="button" class="tool ${e.tool === "draw" ? "active" : ""}" @click=${() => e.onSetTool("draw")}>
              <span class="button-content">Draw <kbd>D</kbd></span>
            </button>
            <button type="button" class="tool ${e.tool === "pin" ? "active" : ""}" @click=${() => e.onSetTool("pin")}>
              <span class="button-content">Pin <kbd>P</kbd></span>
            </button>
            <button type="button" class="secondary" ?disabled=${!e.canUndo} @click=${e.onUndo}>
              <span class="button-content">Undo <kbd>⌘Z</kbd></span>
            </button>
            <button type="button" class="secondary" @click=${e.onClear}>Clear</button>
            <button type="button" class="secondary" @click=${e.onClose}>Cancel</button>
            <button type="button" class="primary" @click=${e.onReview}>
              <span class="button-content">Review <kbd>↵</kbd></span>
            </button>
          </div>
        ` : l}

    <div class="backdrop ${e.phase === "form" ? "open" : ""}" @click=${e.onClose}></div>

    <div class="modal ${e.phase === "form" ? "open" : ""}">
      ${e.success ? c`
            <div class="success">
              <h3>Feedback sent</h3>
              <p class="muted">Your notes are on their way to the feedback loop.</p>
            </div>
          ` : c`
            <div class="section">
              <div class="row">
                <div>
                  <h2>${e.heading}</h2>
                  <p class="muted">${e.description}</p>
                </div>
                <button type="button" class="close" @click=${e.onClose} aria-label="Close">x</button>
              </div>
              ${e.screenshotLoading ? c`<p class="muted" style="margin-top:16px;">Capturing screenshot…</p>` : e.screenshot ? c`<div class="preview"><img src=${e.screenshot} alt="Annotated screenshot" /></div>` : l}

              ${e.pins.length ? c`
                    <div class="pins">
                      ${e.pins.map((t, n) => c`
                          <div class="pin-note ${e.selectedPinId === t.id ? "selected" : ""}">
                            <span class="pin-badge">${n + 1}</span>
                            <input
                              type="text"
                              .value=${t.note ?? ""}
                              placeholder="Add a note for this pin"
                              @input=${(t) => e.onUpdatePinNote(n, t.target.value)}
                            />
                            <button type="button" class="secondary" @click=${() => e.onRemovePin(n)}>Remove</button>
                          </div>
                        `)}
                    </div>
                  ` : l}

              <label>How did this feel?</label>
              <div class="rating">
                ${O.map((t) => c`
                    <button type="button" class=${e.rating === t.value ? "active" : ""} @click=${() => e.onSelectRating(t.value)}>
                      ${t.emoji}
                    </button>
                  `)}
              </div>
              ${e.requireRating && e.rating == null ? c`<div class="rating-hint">Pick how it felt to send your feedback.</div>` : l}

              <label>What’s this about?</label>
              <div class="chips">
                ${e.categoryList.map((t) => c`
                    <button type="button" class="chip ${e.category === t ? "active" : ""}" @click=${() => e.onSelectCategory(t)}>
                      ${t}
                    </button>
                  `)}
              </div>

              <label for="message">What should we know?</label>
              <textarea
                id="message"
                .value=${e.message}
                placeholder="Describe what happened, what you expected, and why it matters."
                @input=${(t) => e.onMessageInput(t.target.value)}
              ></textarea>

              ${e.error ? c`<div class="error">${e.error}</div>` : l}
            </div>

            <div class="footer">
              <button type="button" class="secondary" @click=${e.onClose}>Cancel</button>
              <button type="button" class="primary" ?disabled=${e.isSubmitting || e.requireRating && e.rating == null}
                @click=${e.onSubmit}>
                ${e.isSubmitting ? "Sending…" : "Send to feedback loop"}
              </button>
            </div>
          `}
    </div>
  `;
}
var A = "data:image/svg+xml,%3Csvg%20width%3D%22512%22%20height%3D%22512%22%20viewBox%3D%220%200%20512%20512%22%20fill%3D%22none%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%0A%20%20%3Cdefs%3E%0A%20%20%20%20%3CradialGradient%20id%3D%22bg%22%20cx%3D%220%22%20cy%3D%220%22%20r%3D%221%22%20gradientUnits%3D%22userSpaceOnUse%22%20gradientTransform%3D%22translate(256%20256)%20rotate(90)%20scale(256)%22%3E%0A%20%20%20%20%20%20%3Cstop%20stop-color%3D%22%23E9F6CF%22%2F%3E%0A%20%20%20%20%20%20%3Cstop%20offset%3D%220.35%22%20stop-color%3D%22%23A8D5B6%22%2F%3E%0A%20%20%20%20%20%20%3Cstop%20offset%3D%220.7%22%20stop-color%3D%22%236CB7D4%22%2F%3E%0A%20%20%20%20%20%20%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2388C89B%22%2F%3E%0A%20%20%20%20%3C%2FradialGradient%3E%0A%20%20%3C%2Fdefs%3E%0A%20%20%3Ccircle%20cx%3D%22256%22%20cy%3D%22256%22%20r%3D%22248%22%20fill%3D%22url(%23bg)%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22256%22%20cy%3D%22256%22%20r%3D%22220%22%20stroke%3D%22%23EAF58A%22%20stroke-width%3D%2218%22%20stroke-opacity%3D%220.7%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22256%22%20cy%3D%22256%22%20r%3D%22184%22%20stroke%3D%22%23D9F5D5%22%20stroke-width%3D%2218%22%20stroke-opacity%3D%220.8%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22256%22%20cy%3D%22256%22%20r%3D%22148%22%20stroke%3D%22%23C6EFD8%22%20stroke-width%3D%2218%22%20stroke-opacity%3D%220.85%22%2F%3E%0A%20%20%3Cellipse%20cx%3D%22256%22%20cy%3D%22384%22%20rx%3D%22136%22%20ry%3D%2242%22%20fill%3D%22%2394C47D%22%20fill-opacity%3D%220.9%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M193%20335C180%20299%20182%20240%20204%20201C218%20177%20246%20163%20279%20168C321%20175%20343%20205%20343%20251C343%20291%20328%20318%20299%20340L295%20389H229L227%20352C215%20347%20204%20343%20193%20335Z%22%20fill%3D%22%2383B46A%22%20stroke%3D%22%23203820%22%20stroke-width%3D%229%22%20stroke-linejoin%3D%22round%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M198%20246C210%20229%20231%20217%20256%20217C281%20217%20302%20229%20314%20246%22%20stroke%3D%22%23203820%22%20stroke-width%3D%228%22%20stroke-linecap%3D%22round%22%2F%3E%0A%20%20%3Cellipse%20cx%3D%22236%22%20cy%3D%22244%22%20rx%3D%2228%22%20ry%3D%2221%22%20fill%3D%22white%22%20stroke%3D%22%230E1712%22%20stroke-width%3D%226%22%2F%3E%0A%20%20%3Cellipse%20cx%3D%22286%22%20cy%3D%22244%22%20rx%3D%2228%22%20ry%3D%2221%22%20fill%3D%22white%22%20stroke%3D%22%230E1712%22%20stroke-width%3D%226%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22242%22%20cy%3D%22246%22%20r%3D%2210%22%20fill%3D%22%230E1712%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22280%22%20cy%3D%22246%22%20r%3D%2210%22%20fill%3D%22%230E1712%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M219%20307C246%20290%20274%20289%20307%20305%22%20stroke%3D%22%237B4E32%22%20stroke-width%3D%2220%22%20stroke-linecap%3D%22round%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M117%20398C186%20433%20331%20441%20392%20400%22%20stroke%3D%22white%22%20stroke-opacity%3D%220.85%22%20stroke-width%3D%228%22%20stroke-linecap%3D%22round%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M100%2048C142%2020%20204%2012%20256%2012C308%2012%20370%2020%20412%2048%22%20stroke%3D%22%23476B38%22%20stroke-width%3D%2216%22%20stroke-linecap%3D%22round%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22256%22%20cy%3D%22256%22%20r%3D%22248%22%20stroke%3D%22%234F743F%22%20stroke-width%3D%2210%22%2F%3E%0A%3C%2Fsvg%3E";
//#endregion
//#region \0@oxc-project+runtime@0.122.0/helpers/decorate.js
function j(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
//#endregion
//#region src/widget/components/feedback-widget.ts
var M = class extends o {
	static {
		this.styles = D;
	}
	constructor() {
		super(), this.apiUrl = "/api/feedback", this.heading = "Send feedback", this.description = "Capture the issue, add context, and send it straight into triage.", this.project = "", this.position = "bottom-right", this.accentColor = "", this.triggerImage = A, this.disabled = !1, this.screenshotEnabled = !0, this.config = {}, this.metadata = {}, this.phase = "idle", this.rating = null, this.category = null, this.message = "", this.screenshot = null, this.screenshotLoading = !1, this.isSubmitting = !1, this.success = !1, this.error = "", this.idempotencyKey = null, this.successTimer = null, this.startAnnotating = () => {
			this.disabled || (this.phase = "annotate", this.style.zIndex = "10003", this.error = "", this.dispatchEvent(new CustomEvent("feedback-opened", {
				bubbles: !0,
				composed: !0
			})), this.annotations.start());
		}, this.finishAnnotating = () => {
			this.phase = "form", this.runScreenshot();
		}, this.closeWidget = () => {
			this.annotations.stop(), this.phase = "idle", this.style.zIndex = "", this.reset(), this.dispatchEvent(new CustomEvent("feedback-closed", {
				bubbles: !0,
				composed: !0
			}));
		}, this.submitFeedback = async () => {
			if (this.config.requireRating && this.rating == null) {
				this.error = "Pick how it felt before sending.";
				return;
			}
			this.error = "", this.isSubmitting = !0, this.idempotencyKey ||= crypto.randomUUID();
			let e = w({
				message: this.message,
				rating: this.rating,
				category: this.category,
				version: this.config.version ?? "",
				project: this.project,
				screenshot: this.screenshot,
				pins: this.annotations.pins,
				metadata: this.metadata
			}), t = i.safeParse(e);
			if (!t.success) {
				this.error = t.error.issues[0]?.message ?? "Invalid feedback payload.", this.isSubmitting = !1;
				return;
			}
			try {
				let e = await fetch(this.apiUrl, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"Idempotency-Key": this.idempotencyKey
					},
					body: JSON.stringify(t.data)
				}), n = await e.json().catch(() => null);
				if (!e.ok) throw Error(n?.error ?? `Request failed with ${e.status}`);
				this.success = !0, this.dispatchEvent(new CustomEvent("feedback-submitted", {
					detail: n,
					bubbles: !0,
					composed: !0
				})), this.successTimer = window.setTimeout(() => this.closeWidget(), 1800);
			} catch (e) {
				let t = e instanceof Error ? e.message : "Feedback submission failed.";
				this.error = t, this.dispatchEvent(new CustomEvent("feedback-error", {
					detail: { error: t },
					bubbles: !0,
					composed: !0
				}));
			} finally {
				this.isSubmitting = !1;
			}
		};
		let e = this;
		this.annotations = new C({
			requestUpdate: () => e.requestUpdate(),
			finishAnnotating: () => e.finishAnnotating(),
			get accentColorValue() {
				return e.accentColorValue;
			}
		});
	}
	get categoryList() {
		return (this.config.categories ?? "Bug,Feature request,Usability,Performance,Other").split(",").map((e) => e.trim()).filter(Boolean);
	}
	get accentColorValue() {
		return this.accentColor || "#295f49";
	}
	disconnectedCallback() {
		this.clearSuccessTimer(), this.annotations.stop(), super.disconnectedCallback();
	}
	updated(e) {
		super.updated(e), (e.has("accentColor") || e.has("config")) && this.applyThemeTokens(), e.has("config") && this.setAttribute("size", this.config.size ?? "md");
	}
	open() {
		this.disabled || this.phase !== "idle" || this.startAnnotating();
	}
	close() {
		this.closeWidget();
	}
	applyThemeTokens() {
		this.accentColor ? (this.style.setProperty("--feedback-accent", this.accentColor), this.style.setProperty("--feedback-accent-soft", `${this.accentColor}1A`)) : (this.style.removeProperty("--feedback-accent"), this.style.removeProperty("--feedback-accent-soft"));
		let e = this.config.launcherBackground;
		if (!e) {
			this.style.removeProperty("--feedback-launcher-bg");
			return;
		}
		this.style.setProperty("--feedback-launcher-bg", e);
	}
	reset() {
		this.clearSuccessTimer(), this.rating = null, this.category = null, this.message = "", this.screenshot = null, this.screenshotLoading = !1, this.isSubmitting = !1, this.success = !1, this.error = "", this.idempotencyKey = null, this.annotations.reset();
	}
	clearSuccessTimer() {
		this.successTimer !== null && (clearTimeout(this.successTimer), this.successTimer = null);
	}
	async runScreenshot() {
		if (!this.screenshotEnabled) {
			this.annotations.stop(), this.screenshot = null, this.screenshotLoading = !1;
			return;
		}
		this.screenshotLoading = !0;
		try {
			this.screenshot = await E({
				hostElement: this,
				overlayCanvas: this.annotations.getOverlayCanvas(),
				hasAnnotations: this.annotations.hasAnnotations,
				captureFonts: this.config.captureFonts,
				pixelRatio: this.config.pixelRatio
			});
		} catch (e) {
			console.error("Screenshot capture failed", e), this.error = "Screenshot capture failed on this page.", this.screenshot = null;
		} finally {
			this.annotations.stop(), this.screenshotLoading = !1;
		}
	}
	render() {
		return k({
			phase: this.phase,
			disabled: this.disabled,
			triggerImage: this.triggerImage,
			heading: this.heading,
			description: this.description,
			tool: this.annotations.tool,
			canUndo: this.annotations.canUndo,
			success: this.success,
			screenshotLoading: this.screenshotLoading,
			screenshot: this.screenshot,
			pins: this.annotations.pins,
			selectedPinId: this.annotations.selectedPinId,
			rating: this.rating,
			category: this.category,
			categoryList: this.categoryList,
			message: this.message,
			error: this.error,
			isSubmitting: this.isSubmitting,
			requireRating: this.config.requireRating ?? !1,
			onStartAnnotating: this.startAnnotating,
			onSetTool: (e) => this.annotations.setTool(e),
			onUndo: this.annotations.undo,
			onClear: this.annotations.clear,
			onClose: this.closeWidget,
			onReview: this.finishAnnotating,
			onUpdatePinNote: (e, t) => this.annotations.updatePinNote(e, t),
			onRemovePin: (e) => this.annotations.removePin(e),
			onSelectRating: (e) => {
				this.rating = e;
			},
			onSelectCategory: (e) => {
				this.category = e;
			},
			onMessageInput: (e) => {
				this.message = e;
			},
			onSubmit: this.submitFeedback
		});
	}
};
j([u({
	type: String,
	attribute: "api-url"
})], M.prototype, "apiUrl", void 0), j([u({ type: String })], M.prototype, "heading", void 0), j([u({ type: String })], M.prototype, "description", void 0), j([u({ type: String })], M.prototype, "project", void 0), j([u({
	type: String,
	reflect: !0
})], M.prototype, "position", void 0), j([u({
	type: String,
	attribute: "accent-color"
})], M.prototype, "accentColor", void 0), j([u({
	type: String,
	attribute: "trigger-image"
})], M.prototype, "triggerImage", void 0), j([u({
	type: Boolean,
	reflect: !0
})], M.prototype, "disabled", void 0), j([u({
	type: Boolean,
	attribute: "screenshot-enabled"
})], M.prototype, "screenshotEnabled", void 0), j([u({
	attribute: "config",
	converter: {
		fromAttribute(e) {
			if (!e) return {};
			try {
				let t = JSON.parse(e);
				if (!t || typeof t != "object" || Array.isArray(t)) return {};
				let n = t, r = {};
				return (n.size === "sm" || n.size === "md" || n.size === "lg") && (r.size = n.size), typeof n.categories == "string" && (r.categories = n.categories), typeof n.launcherBackground == "string" && (r.launcherBackground = n.launcherBackground), typeof n.version == "string" && (r.version = n.version), typeof n.captureFonts == "boolean" && (r.captureFonts = n.captureFonts), typeof n.requireRating == "boolean" && (r.requireRating = n.requireRating), typeof n.pixelRatio == "number" && Number.isFinite(n.pixelRatio) && n.pixelRatio > 0 && (r.pixelRatio = n.pixelRatio), r;
			} catch {
				return {};
			}
		},
		toAttribute(e) {
			return e ? JSON.stringify(e) : null;
		}
	}
})], M.prototype, "config", void 0), j([u({
	attribute: "metadata",
	converter: {
		fromAttribute(e) {
			if (!e) return {};
			try {
				let t = JSON.parse(e);
				return !t || typeof t != "object" || Array.isArray(t) ? {} : Object.fromEntries(Object.entries(t).map(([e, t]) => [e, String(t)]));
			} catch {
				return {};
			}
		},
		toAttribute(e) {
			return e ? JSON.stringify(e) : null;
		}
	}
})], M.prototype, "metadata", void 0), j([d()], M.prototype, "phase", void 0), j([d()], M.prototype, "rating", void 0), j([d()], M.prototype, "category", void 0), j([d()], M.prototype, "message", void 0), j([d()], M.prototype, "screenshot", void 0), j([d()], M.prototype, "screenshotLoading", void 0), j([d()], M.prototype, "isSubmitting", void 0), j([d()], M.prototype, "success", void 0), j([d()], M.prototype, "error", void 0), customElements.get("feedback-widget") || customElements.define("feedback-widget", M);
//#endregion
export { M as FeedbackWidgetElement, e as feedbackContextSchema, t as feedbackErrorSchema, n as feedbackPinSchema, r as feedbackResponseSchema, i as feedbackSubmissionSchema, a as normalizeFeedbackSubmission };
