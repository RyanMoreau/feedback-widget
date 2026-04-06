import { LitElement, css, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { toCanvas } from 'html-to-image';
import { feedbackSubmissionSchema, type FeedbackPin, type FeedbackSubmission } from '../../lib/feedback/schema';

type AnnotationTool = 'highlight' | 'draw' | 'pin';
type WidgetPhase = 'idle' | 'annotate' | 'form';
type WidgetPosition = 'bottom-right' | 'bottom-left';

@customElement('feedback-widget')
export class FeedbackWidgetElement extends LitElement {
  static styles = css`
    :host {
      --feedback-accent: #295f49;
      --feedback-accent-soft: #dff3df;
      --feedback-accent-contrast: #ffffff;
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
      width: 92px;
      height: 92px;
      padding: 0;
      border: 0;
      border-radius: 999px;
      overflow: hidden;
      cursor: pointer;
      box-shadow: 0 18px 42px rgba(34, 68, 54, 0.28);
      background:
        radial-gradient(circle at 30% 30%, #f7ffe6 0%, #b9e5be 32%, #63afc7 62%, #87c691 100%);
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
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }

    .tooltip {
      position: absolute;
      right: 108px;
      bottom: 30px;
      padding: 10px 14px;
      border-radius: 999px;
      white-space: nowrap;
      background: rgba(17, 35, 27, 0.92);
      color: white;
      font-size: 13px;
      opacity: 0;
      transform: translateY(4px);
      pointer-events: none;
      transition: opacity 180ms ease, transform 180ms ease;
    }

    :host([position='bottom-left']) .tooltip {
      right: auto;
      left: 108px;
    }

    :host(:hover) .tooltip {
      opacity: 1;
      transform: translateY(0);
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
    }

    .rating button {
      width: 44px;
      height: 44px;
      border-radius: 14px;
      border: 1px solid var(--feedback-border);
      background: white;
      cursor: pointer;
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
        width: 76px;
        height: 76px;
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
    }
  `;

  @property({ type: String, attribute: 'api-url' }) apiUrl = '/api/feedback';
  @property({ type: String }) categories = 'Bug,Feature request,Usability,Performance,Other';
  @property({ type: String }) heading = 'Send feedback';
  @property({ type: String }) description = 'Capture the issue, add context, and send it straight into triage.';
  @property({ type: String }) version = '';
  @property({ type: String }) project = '';
  @property({ type: String, reflect: true }) position: WidgetPosition = 'bottom-right';
  @property({ type: String, attribute: 'accent-color' }) accentColor = '';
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
  @state() private pins: FeedbackPin[] = [];
  @state() private tool: AnnotationTool = 'highlight';
  @state() private isSubmitting = false;
  @state() private success = false;
  @state() private error = '';
  @state() private hasAnnotations = false;

  private overlayCanvas: HTMLCanvasElement | null = null;
  private drawing = false;
  private lastPoint: { x: number; y: number } | null = null;
  private highlightStart: { x: number; y: number } | null = null;
  private savedCanvasState: ImageData | null = null;
  private idempotencyKey: string | null = null;

  private get categoryList(): string[] {
    return this.categories.split(',').map((item) => item.trim()).filter(Boolean);
  }

  connectedCallback() {
    super.connectedCallback();
    this.applyThemeTokens();
  }

  updated(changedProperties: Map<string, unknown>) {
    super.updated(changedProperties);
    if (changedProperties.has('accentColor')) {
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
      return;
    }

    this.style.setProperty('--feedback-accent', this.accentColor);
    this.style.setProperty('--feedback-accent-soft', `${this.accentColor}1A`);
  }

  private startAnnotating() {
    if (this.disabled) return;
    this.phase = 'annotate';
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
    this.idempotencyKey = null;
  }

  private createOverlay() {
    this.removeOverlay();
    const canvas = document.createElement('canvas');
    const ratio = window.devicePixelRatio || 1;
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
    if (this.tool === 'pin') {
      this.addOverlayPin(event);
      return;
    }

    event.preventDefault();
    this.drawing = true;
    const point = this.getOverlayPoint(event);
    this.lastPoint = point;

    if (this.tool === 'highlight' && this.overlayCanvas) {
      const ctx = this.overlayCanvas.getContext('2d');
      if (!ctx) return;
      this.highlightStart = point;
      this.savedCanvasState = ctx.getImageData(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    }
  };

  private onOverlayMove = (event: MouseEvent | TouchEvent) => {
    if (!this.drawing || !this.overlayCanvas) return;
    event.preventDefault();

    const point = this.getOverlayPoint(event);
    const ctx = this.overlayCanvas.getContext('2d');
    if (!ctx) return;

    if (this.tool === 'draw') {
      if (!this.lastPoint) return;
      ctx.strokeStyle = '#1f6e4b';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.lastPoint.x, this.lastPoint.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
      this.lastPoint = point;
      this.hasAnnotations = true;
      return;
    }

    if (this.tool === 'highlight' && this.highlightStart && this.savedCanvasState) {
      ctx.putImageData(this.savedCanvasState, 0, 0);
      const x = Math.min(this.highlightStart.x, point.x);
      const y = Math.min(this.highlightStart.y, point.y);
      const width = Math.abs(point.x - this.highlightStart.x);
      const height = Math.abs(point.y - this.highlightStart.y);
      ctx.fillStyle = 'rgba(235, 255, 116, 0.25)';
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = '#1f6e4b';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 4]);
      ctx.strokeRect(x, y, width, height);
      ctx.setLineDash([]);
      this.hasAnnotations = true;
    }
  };

  private onOverlayUp = () => {
    this.drawing = false;
    this.lastPoint = null;
    this.highlightStart = null;
    this.savedCanvasState = null;
  };

  private addOverlayPin(event: MouseEvent | TouchEvent) {
    if (!this.overlayCanvas) return;
    const point = this.getOverlayPoint(event);
    this.pins = [
      ...this.pins,
      {
        x: (point.x / window.innerWidth) * 100,
        y: (point.y / window.innerHeight) * 100,
        note: '',
      },
    ];
    this.hasAnnotations = true;
    this.drawOverlayPins();
  }

  private drawOverlayPins() {
    if (!this.overlayCanvas) return;
    const ctx = this.overlayCanvas.getContext('2d');
    if (!ctx) return;

    this.pins.forEach((pin, index) => {
      const x = (pin.x / 100) * window.innerWidth;
      const y = (pin.y / 100) * window.innerHeight;
      ctx.fillStyle = '#1f6e4b';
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

  private clearOverlay() {
    if (!this.overlayCanvas) return;
    const ctx = this.overlayCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    this.pins = [];
    this.hasAnnotations = false;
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
      const canvas = await toCanvas(document.body, {
        pixelRatio: 0.6,
        filter: (element) => {
          if (!(element instanceof Element)) return true;
          return element !== host && !host.contains(element) && element !== this.overlayCanvas;
        },
      });

      if (overlayImage) {
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(overlayImage, 0, 0, canvas.width, canvas.height);
      }

      this.screenshot = canvas.toDataURL('image/jpeg', 0.82);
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
    this.pins = this.pins.filter((_, current) => current !== index);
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
              <button class="tool ${this.tool === 'highlight' ? 'active' : ''}" @click=${() => (this.tool = 'highlight')}>Highlight</button>
              <button class="tool ${this.tool === 'draw' ? 'active' : ''}" @click=${() => (this.tool = 'draw')}>Draw</button>
              <button class="tool ${this.tool === 'pin' ? 'active' : ''}" @click=${() => (this.tool = 'pin')}>Pin</button>
              <button class="secondary" @click=${this.clearOverlay}>Clear</button>
              <button class="secondary" @click=${this.closeWidget}>Cancel</button>
              <button class="primary" @click=${this.finishAnnotating}>Done</button>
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
                  <button class="close" @click=${this.closeWidget} aria-label="Close">x</button>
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
                            <div class="pin-note">
                              <span class="pin-badge">${index + 1}</span>
                              <input
                                type="text"
                                .value=${pin.note ?? ''}
                                placeholder="Add a note for this pin"
                                @input=${(event: Event) =>
                                  this.updatePinNote(index, (event.target as HTMLInputElement).value)}
                              />
                              <button class="secondary" @click=${() => this.removePin(index)}>Remove</button>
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
                      <button class=${this.rating === item.value ? 'active' : ''} @click=${() => (this.rating = item.value)}>
                        ${item.emoji}
                      </button>
                    `,
                  )}
                </div>

                <label>What’s this about?</label>
                <div class="chips">
                  ${this.categoryList.map(
                    (category) => html`
                      <button class="chip ${this.category === category ? 'active' : ''}" @click=${() => (this.category = category)}>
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
                <button class="secondary" @click=${this.closeWidget}>Cancel</button>
                <button class="primary" ?disabled=${this.isSubmitting} @click=${this.submitFeedback}>
                  ${this.isSubmitting ? 'Sending…' : 'Send to feedback loop'}
                </button>
              </div>
            `}
      </div>
    `;
  }
}
