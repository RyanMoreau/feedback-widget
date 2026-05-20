import { LitElement, css, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { toCanvas } from 'html-to-image';
import { feedbackSubmissionSchema, type FeedbackPin, type FeedbackSubmission } from '../../lib/feedback/schema';

type AnnotationTool = 'highlight' | 'draw' | 'pin';
type WidgetPhase = 'idle' | 'annotate' | 'form';
type WidgetPosition = 'bottom-right' | 'bottom-left';
type WidgetSize = 'sm' | 'md' | 'lg';
type OverlayPoint = { x: number; y: number };
type HighlightAnnotation = { id: string; x: number; y: number; width: number; height: number };
type StrokeAnnotation = { id: string; points: OverlayPoint[] };
type PinAnnotation = FeedbackPin & { id: string };
type AnnotationHistoryEntry =
  | { kind: 'highlight'; id: string }
  | { kind: 'stroke'; id: string }
  | { kind: 'pin'; id: string };
type DragMode =
  | 'idle'
  | 'create-highlight'
  | 'move-highlight'
  | 'resize-highlight'
  | 'draw-stroke'
  | 'move-pin'
  | 'move-stroke';

@customElement('feedback-widget')
export class FeedbackWidgetElement extends LitElement {
  static styles = css`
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
  `;

  @property({ type: String, attribute: 'api-url' }) apiUrl = '/api/feedback';
  @property({ type: String }) categories = 'Bug,Feature request,Usability,Performance,Other';
  @property({ type: String }) heading = 'Send feedback';
  @property({ type: String }) description = 'Capture the issue, add context, and send it straight into triage.';
  @property({ type: String }) version = '';
  @property({ type: String }) project = '';
  @property({ type: String, reflect: true }) position: WidgetPosition = 'bottom-right';
  @property({ type: String, reflect: true }) size: WidgetSize = 'md';
  @property({ type: String, attribute: 'accent-color' }) accentColor = '';
  @property({ type: String, attribute: 'launcher-background' }) launcherBackground = '';
  @property({ type: String, attribute: 'trigger-image' }) triggerImage = '/trigger-art.svg';
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, attribute: 'screenshot-enabled' }) screenshotEnabled = true;
  @property({
    attribute: 'metadata',
    converter: {
      fromAttribute(value: string | null): Record<string, string> {
        if (!value) return {};
        try {
          const parsed = JSON.parse(value) as unknown;
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return {};
          }
          return Object.fromEntries(
            Object.entries(parsed).map(([key, entry]) => [key, String(entry)]),
          );
        } catch {
          return {};
        }
      },
      toAttribute(value: Record<string, string> | null): string | null {
        return value ? JSON.stringify(value) : null;
      },
    },
  })
  metadata: Record<string, string> = {};

  @state() private phase: WidgetPhase = 'idle';
  @state() private rating: number | null = null;
  @state() private category: string | null = null;
  @state() private message = '';
  @state() private screenshot: string | null = null;
  @state() private screenshotLoading = false;
  @state() private pins: PinAnnotation[] = [];
  @state() private tool: AnnotationTool = 'highlight';
  @state() private isSubmitting = false;
  @state() private success = false;
  @state() private error = '';
  @state() private hasAnnotations = false;
  @state() private canUndo = false;

  private overlayCanvas: HTMLCanvasElement | null = null;
  private overlayRatio = 1;
  private drawing = false;
  private idempotencyKey: string | null = null;
  private highlights: HighlightAnnotation[] = [];
  private strokes: StrokeAnnotation[] = [];
  private history: AnnotationHistoryEntry[] = [];
  private selectedHighlightId: string | null = null;
  private selectedStrokeId: string | null = null;
  private selectedPinId: string | null = null;
  private dragMode: DragMode = 'idle';
  private dragAnchor: OverlayPoint | null = null;
  private activeStrokePoints: OverlayPoint[] = [];
  private previewHighlight: HighlightAnnotation | null = null;

  private get categoryList(): string[] {
    return this.categories.split(',').map((item) => item.trim()).filter(Boolean);
  }

  private get accentColorValue(): string {
    return this.accentColor || '#295f49';
  }

  private get selectedHighlight(): HighlightAnnotation | null {
    return this.highlights.find((highlight) => highlight.id === this.selectedHighlightId) ?? null;
  }

  private get selectedStroke(): StrokeAnnotation | null {
    return this.strokes.find((stroke) => stroke.id === this.selectedStrokeId) ?? null;
  }

  private get selectedPin(): PinAnnotation | null {
    return this.pins.find((pin) => pin.id === this.selectedPinId) ?? null;
  }

  private clearSelection() {
    this.selectedHighlightId = null;
    this.selectedStrokeId = null;
    this.selectedPinId = null;
  }

  private syncAnnotationState() {
    this.hasAnnotations = Boolean(this.highlights.length || this.strokes.length || this.pins.length);
    this.canUndo = this.history.length > 0;
  }

  private getOverlayContext() {
    return this.overlayCanvas?.getContext('2d') ?? null;
  }

  private redrawOverlay() {
    if (!this.overlayCanvas) return;
    const ctx = this.getOverlayContext();
    if (!ctx) return;

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const highlight of this.highlights) {
      this.drawHighlight(ctx, highlight, highlight.id === this.selectedHighlightId);
    }

    if (this.previewHighlight) {
      this.drawHighlight(ctx, this.previewHighlight, false);
    }

    for (const stroke of this.strokes) {
      this.drawStroke(ctx, stroke.points, stroke.id === this.selectedStrokeId);
    }

    if (this.activeStrokePoints.length > 1) {
      this.drawStroke(ctx, this.activeStrokePoints);
    }

    this.drawPins(ctx);
  }

  private drawHighlight(ctx: CanvasRenderingContext2D, highlight: HighlightAnnotation, selected: boolean) {
    ctx.fillStyle = `${this.accentColorValue}33`;
    ctx.fillRect(highlight.x, highlight.y, highlight.width, highlight.height);
    ctx.strokeStyle = this.accentColorValue;
    ctx.lineWidth = selected ? 3 : 2;
    ctx.setLineDash([8, 4]);
    ctx.strokeRect(highlight.x, highlight.y, highlight.width, highlight.height);
    ctx.setLineDash([]);

    if (!selected) return;

    const handleSize = 10;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(
      highlight.x + highlight.width - handleSize / 2,
      highlight.y + highlight.height - handleSize / 2,
      handleSize,
      handleSize,
    );
    ctx.strokeStyle = this.accentColorValue;
    ctx.lineWidth = 2;
    ctx.strokeRect(
      highlight.x + highlight.width - handleSize / 2,
      highlight.y + highlight.height - handleSize / 2,
      handleSize,
      handleSize,
    );
  }

  private drawStroke(ctx: CanvasRenderingContext2D, points: OverlayPoint[], selected = false) {
    if (points.length < 2) return;
    ctx.strokeStyle = this.accentColorValue;
    ctx.lineWidth = selected ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const point of points.slice(1)) {
      ctx.lineTo(point.x, point.y);
    }
    ctx.stroke();
  }

  private drawPins(ctx: CanvasRenderingContext2D) {
    this.pins.forEach((pin, index) => {
      const x = (pin.x / 100) * window.innerWidth;
      const y = (pin.y / 100) * window.innerHeight;
      const selected = pin.id === this.selectedPinId;
      if (selected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 20, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = this.accentColorValue;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(index + 1), x, y);
    });
  }

  private getResizeHandleBounds(highlight: HighlightAnnotation) {
    const handleSize = 16;
    return {
      x: highlight.x + highlight.width - handleSize / 2,
      y: highlight.y + highlight.height - handleSize / 2,
      width: handleSize,
      height: handleSize,
    };
  }

  private isPointInRect(point: OverlayPoint, rect: { x: number; y: number; width: number; height: number }) {
    return (
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
    );
  }

  private findHighlightAt(point: OverlayPoint) {
    return [...this.highlights].reverse().find((highlight) => this.isPointInRect(point, highlight)) ?? null;
  }

  private findPinAt(point: OverlayPoint) {
    return (
      [...this.pins].reverse().find((pin) => {
        const x = (pin.x / 100) * window.innerWidth;
        const y = (pin.y / 100) * window.innerHeight;
        return Math.hypot(point.x - x, point.y - y) <= 18;
      }) ?? null
    );
  }

  private distanceToSegment(point: OverlayPoint, start: OverlayPoint, end: OverlayPoint) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    if (dx === 0 && dy === 0) return Math.hypot(point.x - start.x, point.y - start.y);

    const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy)));
    const projection = {
      x: start.x + t * dx,
      y: start.y + t * dy,
    };
    return Math.hypot(point.x - projection.x, point.y - projection.y);
  }

  private findStrokeAt(point: OverlayPoint) {
    return (
      [...this.strokes].reverse().find((stroke) => {
        for (let index = 1; index < stroke.points.length; index += 1) {
          if (this.distanceToSegment(point, stroke.points[index - 1], stroke.points[index]) <= 8) {
            return true;
          }
        }
        return false;
      }) ?? null
    );
  }

  private updateOverlayCursor(point?: OverlayPoint) {
    if (!this.overlayCanvas) return;

    if (!point) {
      this.overlayCanvas.style.cursor = this.tool === 'pin' ? 'copy' : 'crosshair';
      return;
    }

    if (this.tool === 'draw') {
      if (this.findStrokeAt(point)) {
        this.overlayCanvas.style.cursor = 'move';
        return;
      }
      this.overlayCanvas.style.cursor = 'crosshair';
      return;
    }

    if (this.tool === 'pin') {
      this.overlayCanvas.style.cursor = this.findPinAt(point) ? 'move' : 'copy';
      return;
    }

    const selectedHighlight = this.selectedHighlight;
    if (selectedHighlight && this.isPointInRect(point, this.getResizeHandleBounds(selectedHighlight))) {
      this.overlayCanvas.style.cursor = 'nwse-resize';
      return;
    }

    if (this.findHighlightAt(point)) {
      this.overlayCanvas.style.cursor = 'move';
      return;
    }

    this.overlayCanvas.style.cursor = 'crosshair';
  }

  private setTool(nextTool: AnnotationTool) {
    this.tool = nextTool;
    this.clearSelection();
    this.previewHighlight = null;
    this.redrawOverlay();
    this.updateOverlayCursor();
  }

  private undoLastAnnotation = () => {
    const lastEntry = this.history.pop();
    if (!lastEntry) return;

    if (lastEntry.kind === 'highlight') {
      this.highlights = this.highlights.filter((highlight) => highlight.id !== lastEntry.id);
      if (this.selectedHighlightId === lastEntry.id) {
        this.selectedHighlightId = null;
      }
    } else if (lastEntry.kind === 'stroke') {
      this.strokes = this.strokes.filter((stroke) => stroke.id !== lastEntry.id);
      if (this.selectedStrokeId === lastEntry.id) {
        this.selectedStrokeId = null;
      }
    } else {
      this.pins = this.pins.filter((pin) => pin.id !== lastEntry.id);
      if (this.selectedPinId === lastEntry.id) {
        this.selectedPinId = null;
      }
    }

    this.syncAnnotationState();
    this.redrawOverlay();
  };

  private onWindowKeyDown = (event: KeyboardEvent) => {
    if (this.phase !== 'annotate') return;

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      this.undoLastAnnotation();
      this.updateOverlayCursor();
      return;
    }

    if (event.key === 'h' || event.key === 'H') {
      event.preventDefault();
      this.setTool('highlight');
      return;
    }

    if (event.key === 'd' || event.key === 'D') {
      event.preventDefault();
      this.setTool('draw');
      return;
    }

    if (event.key === 'p' || event.key === 'P') {
      event.preventDefault();
      this.setTool('pin');
      return;
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.finishAnnotating();
      return;
    }

    if (event.key !== 'Escape') return;

    if (this.selectedHighlightId) {
      this.highlights = this.highlights.filter((highlight) => highlight.id !== this.selectedHighlightId);
      this.history = this.history.filter(
        (entry) => !(entry.kind === 'highlight' && entry.id === this.selectedHighlightId),
      );
      this.selectedHighlightId = null;
      this.syncAnnotationState();
      this.redrawOverlay();
      this.updateOverlayCursor();
      event.preventDefault();
      return;
    }

    if (this.selectedStrokeId) {
      this.strokes = this.strokes.filter((stroke) => stroke.id !== this.selectedStrokeId);
      this.history = this.history.filter((entry) => !(entry.kind === 'stroke' && entry.id === this.selectedStrokeId));
      this.selectedStrokeId = null;
      this.syncAnnotationState();
      this.redrawOverlay();
      this.updateOverlayCursor();
      event.preventDefault();
      return;
    }

    if (this.selectedPinId) {
      this.pins = this.pins.filter((pin) => pin.id !== this.selectedPinId);
      this.history = this.history.filter((entry) => !(entry.kind === 'pin' && entry.id === this.selectedPinId));
      this.selectedPinId = null;
      this.syncAnnotationState();
      this.redrawOverlay();
      this.updateOverlayCursor();
      event.preventDefault();
      return;
    }

    if (this.previewHighlight) {
      this.previewHighlight = null;
      this.dragMode = 'idle';
      this.drawing = false;
      this.redrawOverlay();
      this.updateOverlayCursor();
      event.preventDefault();
    }
  };

  connectedCallback() {
    super.connectedCallback();
    this.applyThemeTokens();
    window.addEventListener('keydown', this.onWindowKeyDown);
  }

  disconnectedCallback() {
    window.removeEventListener('keydown', this.onWindowKeyDown);
    super.disconnectedCallback();
  }

  updated(changedProperties: Map<string, unknown>) {
    super.updated(changedProperties);
    if (changedProperties.has('accentColor') || changedProperties.has('launcherBackground')) {
      this.applyThemeTokens();
    }
  }

  open() {
    if (this.disabled || this.phase !== 'idle') return;
    this.startAnnotating();
  }

  close() {
    this.closeWidget();
  }

  private applyThemeTokens() {
    if (!this.accentColor) {
      this.style.removeProperty('--feedback-accent');
      this.style.removeProperty('--feedback-accent-soft');
    } else {
      this.style.setProperty('--feedback-accent', this.accentColor);
      this.style.setProperty('--feedback-accent-soft', `${this.accentColor}1A`);
    }

    if (!this.launcherBackground) {
      this.style.removeProperty('--feedback-launcher-bg');
      return;
    }

    this.style.setProperty('--feedback-launcher-bg', this.launcherBackground);
  }

  private startAnnotating() {
    if (this.disabled) return;
    this.phase = 'annotate';
    this.style.zIndex = '10003';
    this.error = '';
    this.dispatchEvent(new CustomEvent('feedback-opened', { bubbles: true, composed: true }));
    this.createOverlay();
  }

  private finishAnnotating() {
    this.phase = 'form';
    this.captureScreenshot();
  }

  private closeWidget() {
    this.removeOverlay();
    this.phase = 'idle';
    this.style.zIndex = '';
    this.reset();
    this.dispatchEvent(new CustomEvent('feedback-closed', { bubbles: true, composed: true }));
  }

  private reset() {
    this.rating = null;
    this.category = null;
    this.message = '';
    this.screenshot = null;
    this.screenshotLoading = false;
    this.pins = [];
    this.tool = 'highlight';
    this.isSubmitting = false;
    this.success = false;
    this.error = '';
    this.hasAnnotations = false;
    this.canUndo = false;
    this.idempotencyKey = null;
    this.highlights = [];
    this.strokes = [];
    this.history = [];
    this.selectedHighlightId = null;
    this.selectedStrokeId = null;
    this.selectedPinId = null;
    this.dragMode = 'idle';
    this.dragAnchor = null;
    this.activeStrokePoints = [];
    this.previewHighlight = null;
  }

  private createOverlay() {
    this.removeOverlay();
    const canvas = document.createElement('canvas');
    const ratio = window.devicePixelRatio || 1;
    this.overlayRatio = ratio;
    canvas.width = window.innerWidth * ratio;
    canvas.height = window.innerHeight * ratio;
    canvas.style.cssText = 'position:fixed;inset:0;z-index:10001;width:100vw;height:100vh;cursor:crosshair;touch-action:none;';

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(ratio, ratio);

    canvas.addEventListener('mousedown', this.onOverlayDown);
    canvas.addEventListener('mousemove', this.onOverlayMove);
    canvas.addEventListener('mouseup', this.onOverlayUp);
    canvas.addEventListener('mouseleave', this.onOverlayUp);
    canvas.addEventListener('touchstart', this.onOverlayDown, { passive: false });
    canvas.addEventListener('touchmove', this.onOverlayMove, { passive: false });
    canvas.addEventListener('touchend', this.onOverlayUp);

    document.body.appendChild(canvas);
    this.overlayCanvas = canvas;
    this.redrawOverlay();
    this.updateOverlayCursor();
  }

  private removeOverlay() {
    if (!this.overlayCanvas) return;
    this.overlayCanvas.remove();
    this.overlayCanvas = null;
  }

  private getOverlayPoint(event: MouseEvent | TouchEvent) {
    const clientX = 'touches' in event ? event.touches[0]?.clientX ?? 0 : event.clientX;
    const clientY = 'touches' in event ? event.touches[0]?.clientY ?? 0 : event.clientY;
    return { x: clientX, y: clientY };
  }

  private onOverlayDown = (event: MouseEvent | TouchEvent) => {
    event.preventDefault();
    const point = this.getOverlayPoint(event);

    if (this.tool === 'pin') {
      const targetPin = this.findPinAt(point);
      if (targetPin) {
        this.clearSelection();
        this.selectedPinId = targetPin.id;
        this.dragMode = 'move-pin';
        this.drawing = true;
        this.redrawOverlay();
        return;
      }

      this.addOverlayPin(point);
      return;
    }

    this.drawing = true;

    if (this.tool === 'draw') {
      const targetStroke = this.findStrokeAt(point);
      if (targetStroke) {
        this.clearSelection();
        this.selectedStrokeId = targetStroke.id;
        this.dragMode = 'move-stroke';
        this.dragAnchor = point;
        this.redrawOverlay();
        return;
      }

      this.clearSelection();
      this.dragMode = 'draw-stroke';
      this.activeStrokePoints = [point];
      this.redrawOverlay();
      return;
    }

    const selectedHighlight = this.selectedHighlight;
    if (selectedHighlight && this.isPointInRect(point, this.getResizeHandleBounds(selectedHighlight))) {
      this.dragMode = 'resize-highlight';
      this.drawing = true;
      return;
    }

    const targetHighlight = this.findHighlightAt(point);
    if (targetHighlight) {
      this.clearSelection();
      this.selectedHighlightId = targetHighlight.id;
      this.dragMode = 'move-highlight';
      this.dragAnchor = {
        x: point.x - targetHighlight.x,
        y: point.y - targetHighlight.y,
      };
      this.redrawOverlay();
      return;
    }

    this.clearSelection();
    this.dragMode = 'create-highlight';
    this.previewHighlight = {
      id: crypto.randomUUID(),
      x: point.x,
      y: point.y,
      width: 0,
      height: 0,
    };
    this.redrawOverlay();
  };

  private onOverlayMove = (event: MouseEvent | TouchEvent) => {
    if (!this.overlayCanvas) return;
    const point = this.getOverlayPoint(event);
    this.updateOverlayCursor(point);

    if (!this.drawing) return;
    event.preventDefault();

    if (this.dragMode === 'draw-stroke') {
      this.activeStrokePoints = [...this.activeStrokePoints, point];
      this.redrawOverlay();
      return;
    }

    if (this.dragMode === 'move-stroke' && this.selectedStroke && this.dragAnchor) {
      const deltaX = point.x - this.dragAnchor.x;
      const deltaY = point.y - this.dragAnchor.y;
      this.strokes = this.strokes.map((stroke) =>
        stroke.id === this.selectedStrokeId
          ? {
              ...stroke,
              points: stroke.points.map((strokePoint) => ({
                x: Math.max(0, Math.min(window.innerWidth, strokePoint.x + deltaX)),
                y: Math.max(0, Math.min(window.innerHeight, strokePoint.y + deltaY)),
              })),
            }
          : stroke,
      );
      this.dragAnchor = point;
      this.redrawOverlay();
      return;
    }

    if (this.dragMode === 'move-pin' && this.selectedPinId) {
      this.pins = this.pins.map((pin) =>
        pin.id === this.selectedPinId
          ? {
              ...pin,
              x: Math.max(0, Math.min(100, (point.x / window.innerWidth) * 100)),
              y: Math.max(0, Math.min(100, (point.y / window.innerHeight) * 100)),
            }
          : pin,
      );
      this.redrawOverlay();
      return;
    }

    if (this.dragMode === 'create-highlight' && this.previewHighlight) {
      const anchorX = this.previewHighlight.x;
      const anchorY = this.previewHighlight.y;
      this.previewHighlight = {
        ...this.previewHighlight,
        x: Math.min(anchorX, point.x),
        y: Math.min(anchorY, point.y),
        width: Math.abs(point.x - anchorX),
        height: Math.abs(point.y - anchorY),
      };
      this.redrawOverlay();
      return;
    }

    if (this.dragMode === 'move-highlight' && this.selectedHighlight && this.dragAnchor) {
      const nextX = Math.max(0, Math.min(window.innerWidth - this.selectedHighlight.width, point.x - this.dragAnchor.x));
      const nextY = Math.max(0, Math.min(window.innerHeight - this.selectedHighlight.height, point.y - this.dragAnchor.y));
      this.highlights = this.highlights.map((highlight) =>
        highlight.id === this.selectedHighlightId ? { ...highlight, x: nextX, y: nextY } : highlight,
      );
      this.redrawOverlay();
      return;
    }

    if (this.dragMode === 'resize-highlight' && this.selectedHighlight) {
      const nextWidth = Math.max(12, point.x - this.selectedHighlight.x);
      const nextHeight = Math.max(12, point.y - this.selectedHighlight.y);
      this.highlights = this.highlights.map((highlight) =>
        highlight.id === this.selectedHighlightId
          ? { ...highlight, width: nextWidth, height: nextHeight }
          : highlight,
      );
      this.redrawOverlay();
    }
  };

  private onOverlayUp = () => {
    this.drawing = false;

    if (this.dragMode === 'draw-stroke' && this.activeStrokePoints.length > 1) {
      const id = crypto.randomUUID();
      this.strokes = [...this.strokes, { id, points: [...this.activeStrokePoints] }];
      this.history.push({ kind: 'stroke', id });
    }

    if (this.dragMode === 'create-highlight' && this.previewHighlight) {
      if (this.previewHighlight.width >= 12 && this.previewHighlight.height >= 12) {
        this.highlights = [...this.highlights, this.previewHighlight];
        this.selectedHighlightId = this.previewHighlight.id;
        this.history.push({ kind: 'highlight', id: this.previewHighlight.id });
      }
      this.previewHighlight = null;
    }

    this.dragMode = 'idle';
    this.dragAnchor = null;
    this.activeStrokePoints = [];
    this.syncAnnotationState();
    this.redrawOverlay();
    this.updateOverlayCursor();
  };

  private addOverlayPin(point: OverlayPoint) {
    const id = crypto.randomUUID();
    this.pins = [
      ...this.pins,
      {
        id,
        x: (point.x / window.innerWidth) * 100,
        y: (point.y / window.innerHeight) * 100,
        note: '',
      },
    ];
    this.clearSelection();
    this.selectedPinId = id;
    this.history.push({ kind: 'pin', id });
    this.syncAnnotationState();
    this.redrawOverlay();
    this.updateOverlayCursor(point);
  }

  private clearOverlay() {
    this.highlights = [];
    this.strokes = [];
    this.pins = [];
    this.history = [];
    this.clearSelection();
    this.previewHighlight = null;
    this.activeStrokePoints = [];
    this.dragMode = 'idle';
    this.syncAnnotationState();
    this.redrawOverlay();
  }

  private async captureScreenshot() {
    if (!this.screenshotEnabled) {
      this.removeOverlay();
      this.screenshot = null;
      this.screenshotLoading = false;
      return;
    }

    this.screenshotLoading = true;

    let overlayImage: HTMLImageElement | null = null;
    if (this.overlayCanvas && this.hasAnnotations) {
      const dataUrl = this.overlayCanvas.toDataURL('image/png');
      overlayImage = await new Promise((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = dataUrl;
      });
      this.overlayCanvas.style.display = 'none';
    } else if (this.overlayCanvas) {
      this.overlayCanvas.style.display = 'none';
    }

    try {
      const host = this;
      const viewportCanvas = await toCanvas(document.documentElement, {
        pixelRatio: 0.6,
        width: window.innerWidth,
        height: window.innerHeight,
        style: {
          transform: `translate(${-window.scrollX}px, ${-window.scrollY}px)`,
          transformOrigin: 'top left',
        },
        filter: (element) => {
          if (!(element instanceof Element)) return true;
          if (element === host || host.contains(element) || element === this.overlayCanvas) return false;
          // Skip elements that break SVG foreignObject serialization
          const tag = element.tagName;
          if (tag === 'VIDEO' || tag === 'IFRAME' || tag === 'CANVAS' || tag === 'OBJECT') return false;
          return true;
        },
        imagePlaceholder:
          'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
        skipFonts: true,
      });
      const viewportContext = viewportCanvas.getContext('2d');
      if (!viewportContext) throw new Error('Unable to create viewport canvas');

      if (overlayImage) {
        viewportContext.drawImage(overlayImage, 0, 0, viewportCanvas.width, viewportCanvas.height);
      }

      this.screenshot = viewportCanvas.toDataURL('image/jpeg', 0.82);
    } catch (error) {
      console.error('Screenshot capture failed', error);
      this.error = 'Screenshot capture failed on this page.';
      this.screenshot = null;
    } finally {
      this.removeOverlay();
      this.screenshotLoading = false;
    }
  }

  private updatePinNote(index: number, note: string) {
    this.pins = this.pins.map((pin, current) => (current === index ? { ...pin, note } : pin));
  }

  private removePin(index: number) {
    const targetPin = this.pins[index];
    if (!targetPin) return;
    this.pins = this.pins.filter((_, current) => current !== index);
    this.history = this.history.filter((entry) => !(entry.kind === 'pin' && entry.id === targetPin.id));
    if (this.selectedPinId === targetPin.id) {
      this.selectedPinId = null;
    }
    this.syncAnnotationState();
    this.redrawOverlay();
  }

  private async submitFeedback() {
    this.error = '';
    this.isSubmitting = true;

    if (!this.idempotencyKey) {
      this.idempotencyKey = crypto.randomUUID();
    }

    const payload: FeedbackSubmission = {
      message: this.message.trim(),
      rating: this.rating,
      category: this.category,
      version: this.version || undefined,
      project: this.project || undefined,
      screenshot: this.screenshot,
      pins: this.pins,
      metadata: this.metadata,
      context: {
        url: window.location.href,
        referrer: document.referrer || null,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        device: /Mobi|Android/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
        userAgent: navigator.userAgent,
        language: navigator.language,
        timestamp: new Date().toISOString(),
      },
    };

    const result = feedbackSubmissionSchema.safeParse(payload);
    if (!result.success) {
      this.error = result.error.issues[0]?.message ?? 'Invalid feedback payload.';
      this.isSubmitting = false;
      return;
    }

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': this.idempotencyKey,
        },
        body: JSON.stringify(result.data),
      });

      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(body?.error ?? `Request failed with ${response.status}`);
      }

      this.success = true;
      this.dispatchEvent(
        new CustomEvent('feedback-submitted', {
          detail: body,
          bubbles: true,
          composed: true,
        }),
      );

      window.setTimeout(() => this.closeWidget(), 1800);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Feedback submission failed.';
      this.error = message;
      this.dispatchEvent(
        new CustomEvent('feedback-error', {
          detail: { error: message },
          bubbles: true,
          composed: true,
        }),
      );
    } finally {
      this.isSubmitting = false;
    }
  }

  render() {
    return html`
      ${this.phase !== 'annotate'
        ? html`
            <button
              class="launcher"
              ?disabled=${this.disabled}
              @click=${this.phase === 'idle' ? this.startAnnotating : undefined}
              aria-label="Send feedback"
            >
              ${this.triggerImage
                ? html`<img src=${this.triggerImage} alt="Feedback trigger" />`
                : html`<span>FB</span>`}
            </button>
            ${this.phase === 'idle' ? html`<div class="tooltip">Capture feedback</div>` : nothing}
          `
        : nothing}

      ${this.phase === 'annotate'
        ? html`
            <div class="annotate-bar">
              <button type="button" class="tool ${this.tool === 'highlight' ? 'active' : ''}" @click=${() => this.setTool('highlight')}>
                <span class="button-content">Highlight <kbd>H</kbd></span>
              </button>
              <button type="button" class="tool ${this.tool === 'draw' ? 'active' : ''}" @click=${() => this.setTool('draw')}>
                <span class="button-content">Draw <kbd>D</kbd></span>
              </button>
              <button type="button" class="tool ${this.tool === 'pin' ? 'active' : ''}" @click=${() => this.setTool('pin')}>
                <span class="button-content">Pin <kbd>P</kbd></span>
              </button>
              <button type="button" class="secondary" ?disabled=${!this.canUndo} @click=${this.undoLastAnnotation}>
                <span class="button-content">Undo <kbd>⌘Z</kbd></span>
              </button>
              <button type="button" class="secondary" @click=${this.clearOverlay}>Clear</button>
              <button type="button" class="secondary" @click=${this.closeWidget}>Cancel</button>
              <button type="button" class="primary" @click=${this.finishAnnotating}>
                <span class="button-content">Review <kbd>↵</kbd></span>
              </button>
            </div>
          `
        : nothing}

      <div class="backdrop ${this.phase === 'form' ? 'open' : ''}" @click=${this.closeWidget}></div>

      <div class="modal ${this.phase === 'form' ? 'open' : ''}">
        ${this.success
          ? html`
              <div class="success">
                <h3>Feedback sent</h3>
                <p class="muted">Your notes are on their way to the feedback loop.</p>
              </div>
            `
          : html`
              <div class="section">
                <div class="row">
                  <div>
                    <h2>${this.heading}</h2>
                    <p class="muted">${this.description}</p>
                  </div>
                  <button type="button" class="close" @click=${this.closeWidget} aria-label="Close">x</button>
                </div>
                ${this.screenshotLoading
                  ? html`<p class="muted" style="margin-top:16px;">Capturing screenshot…</p>`
                  : this.screenshot
                    ? html`<div class="preview"><img src=${this.screenshot} alt="Annotated screenshot" /></div>`
                    : nothing}

                ${this.pins.length
                  ? html`
                      <div class="pins">
                        ${this.pins.map(
                          (pin, index) => html`
                            <div class="pin-note ${this.selectedPinId === pin.id ? 'selected' : ''}">
                              <span class="pin-badge">${index + 1}</span>
                              <input
                                type="text"
                                .value=${pin.note ?? ''}
                                placeholder="Add a note for this pin"
                                @input=${(event: Event) =>
                                  this.updatePinNote(index, (event.target as HTMLInputElement).value)}
                              />
                              <button type="button" class="secondary" @click=${() => this.removePin(index)}>Remove</button>
                            </div>
                          `,
                        )}
                      </div>
                    `
                  : nothing}

                <label>How did this feel?</label>
                <div class="rating">
                  ${[
                    { value: 1, emoji: '😠' },
                    { value: 2, emoji: '🙁' },
                    { value: 3, emoji: '😐' },
                    { value: 4, emoji: '🙂' },
                    { value: 5, emoji: '😍' },
                  ].map(
                    (item) => html`
                      <button type="button" class=${this.rating === item.value ? 'active' : ''} @click=${() => (this.rating = item.value)}>
                        ${item.emoji}
                      </button>
                    `,
                  )}
                </div>

                <label>What’s this about?</label>
                <div class="chips">
                  ${this.categoryList.map(
                    (category) => html`
                      <button type="button" class="chip ${this.category === category ? 'active' : ''}" @click=${() => (this.category = category)}>
                        ${category}
                      </button>
                    `,
                  )}
                </div>

                <label for="message">What should we know?</label>
                <textarea
                  id="message"
                  .value=${this.message}
                  placeholder="Describe what happened, what you expected, and why it matters."
                  @input=${(event: Event) => {
                    this.message = (event.target as HTMLTextAreaElement).value;
                  }}
                ></textarea>

                ${this.error ? html`<div class="error">${this.error}</div>` : nothing}
              </div>

              <div class="footer">
                <button type="button" class="secondary" @click=${this.closeWidget}>Cancel</button>
                <button type="button" class="primary" ?disabled=${this.isSubmitting} @click=${this.submitFeedback}>
                  ${this.isSubmitting ? 'Sending…' : 'Send to feedback loop'}
                </button>
              </div>
            `}
      </div>
    `;
  }
}
