import { LitElement } from 'lit';
import { property, state } from 'lit/decorators.js';
import { feedbackSubmissionSchema } from '../../lib/feedback/schema';
import { AnnotationController } from '../annotation-controller';
import { buildFeedbackPayload } from '../feedback-payload';
import { captureAnnotatedScreenshot } from '../screenshot';
import { feedbackWidgetStyles } from '../styles';
import { renderWidget } from '../templates';
import { defaultTriggerArt } from '../trigger-art';
import type { WidgetConfig, WidgetPhase, WidgetPosition } from '../annotation-types';

export class FeedbackWidgetElement extends LitElement {
  static styles = feedbackWidgetStyles;

  @property({ type: String, attribute: 'api-url' }) apiUrl = '/api/feedback';
  @property({ type: String }) heading = 'Send feedback';
  @property({ type: String }) description = 'Capture the issue, add context, and send it straight into triage.';
  @property({ type: String }) project = '';
  @property({ type: String, reflect: true }) position: WidgetPosition = 'bottom-right';
  @property({ type: String, attribute: 'accent-color' }) accentColor = '';
  @property({ type: String, attribute: 'trigger-image' }) triggerImage = defaultTriggerArt;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, attribute: 'screenshot-enabled' }) screenshotEnabled = true;
  // Advanced/tuning knobs, passed as a JSON `config` attribute
  // (e.g. config='{"captureFonts": true, "pixelRatio": 2}'). Separate from
  // the core options above so the everyday API stays flat.
  @property({
    attribute: 'config',
    converter: {
      fromAttribute(value: string | null): WidgetConfig {
        if (!value) return {};
        try {
          const parsed = JSON.parse(value) as unknown;
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return {};
          }
          // Whitelist known keys and validate types, so bad input (e.g. a
          // string pixelRatio or an unknown size) is dropped rather than
          // handed downstream to CSS or html-to-image.
          const raw = parsed as Record<string, unknown>;
          const config: WidgetConfig = {};
          if (raw.size === 'sm' || raw.size === 'md' || raw.size === 'lg') {
            config.size = raw.size;
          }
          if (typeof raw.categories === 'string') config.categories = raw.categories;
          if (typeof raw.launcherBackground === 'string') {
            config.launcherBackground = raw.launcherBackground;
          }
          if (typeof raw.version === 'string') config.version = raw.version;
          if (typeof raw.captureFonts === 'boolean') config.captureFonts = raw.captureFonts;
          if (typeof raw.requireRating === 'boolean') config.requireRating = raw.requireRating;
          if (typeof raw.pixelRatio === 'number' && Number.isFinite(raw.pixelRatio) && raw.pixelRatio > 0) {
            config.pixelRatio = raw.pixelRatio;
          }
          return config;
        } catch {
          return {};
        }
      },
      toAttribute(value: WidgetConfig | null): string | null {
        return value ? JSON.stringify(value) : null;
      },
    },
  })
  config: WidgetConfig = {};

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
  @state() private isSubmitting = false;
  @state() private success = false;
  @state() private error = '';

  private idempotencyKey: string | null = null;
  // Browser handle from window.setTimeout (a number); node's Timeout type is in
  // scope via the server, so pin it explicitly.
  private successTimer: number | null = null;
  private readonly annotations: AnnotationController;

  constructor() {
    super();
    const host = this;
    this.annotations = new AnnotationController({
      requestUpdate: () => host.requestUpdate(),
      finishAnnotating: () => host.finishAnnotating(),
      get accentColorValue() {
        return host.accentColorValue;
      },
    });
  }

  private get categoryList(): string[] {
    const categories =
      this.config.categories ?? 'Bug,Feature request,Usability,Performance,Other';
    return categories.split(',').map((item) => item.trim()).filter(Boolean);
  }

  private get accentColorValue(): string {
    return this.accentColor || '#295f49';
  }

  disconnectedCallback() {
    this.clearSuccessTimer();
    this.annotations.stop();
    super.disconnectedCallback();
  }

  updated(changedProperties: Map<string, unknown>) {
    super.updated(changedProperties);
    if (changedProperties.has('accentColor') || changedProperties.has('config')) {
      this.applyThemeTokens();
    }
    // size lives in `config`; the CSS targets :host([size=…]), so reflect it
    // onto the host attribute. Lit includes `config` in the first update's
    // changedProperties, so this reflects before the first paint and on every
    // later config change.
    if (changedProperties.has('config')) {
      this.setAttribute('size', this.config.size ?? 'md');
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

    const launcherBackground = this.config.launcherBackground;
    if (!launcherBackground) {
      this.style.removeProperty('--feedback-launcher-bg');
      return;
    }

    this.style.setProperty('--feedback-launcher-bg', launcherBackground);
  }

  private startAnnotating = () => {
    if (this.disabled) return;
    this.phase = 'annotate';
    this.style.zIndex = '10003';
    this.error = '';
    this.dispatchEvent(new CustomEvent('feedback-opened', { bubbles: true, composed: true }));
    this.annotations.start();
  };

  private finishAnnotating = () => {
    this.phase = 'form';
    void this.runScreenshot();
  };

  private closeWidget = () => {
    this.annotations.stop();
    this.phase = 'idle';
    this.style.zIndex = '';
    this.reset();
    this.dispatchEvent(new CustomEvent('feedback-closed', { bubbles: true, composed: true }));
  };

  private reset() {
    this.clearSuccessTimer();
    this.rating = null;
    this.category = null;
    this.message = '';
    this.screenshot = null;
    this.screenshotLoading = false;
    this.isSubmitting = false;
    this.success = false;
    this.error = '';
    this.idempotencyKey = null;
    this.annotations.reset();
  }

  private clearSuccessTimer() {
    if (this.successTimer !== null) {
      clearTimeout(this.successTimer);
      this.successTimer = null;
    }
  }

  private async runScreenshot() {
    if (!this.screenshotEnabled) {
      this.annotations.stop();
      this.screenshot = null;
      this.screenshotLoading = false;
      return;
    }

    this.screenshotLoading = true;

    try {
      this.screenshot = await captureAnnotatedScreenshot({
        hostElement: this,
        overlayCanvas: this.annotations.getOverlayCanvas(),
        hasAnnotations: this.annotations.hasAnnotations,
        captureFonts: this.config.captureFonts,
        pixelRatio: this.config.pixelRatio,
      });
    } catch (error) {
      console.error('Screenshot capture failed', error);
      this.error = 'Screenshot capture failed on this page.';
      this.screenshot = null;
    } finally {
      this.annotations.stop();
      this.screenshotLoading = false;
    }
  }

  private submitFeedback = async () => {
    if (this.config.requireRating && this.rating == null) {
      this.error = 'Pick how it felt before sending.';
      return;
    }
    this.error = '';
    this.isSubmitting = true;

    if (!this.idempotencyKey) {
      this.idempotencyKey = crypto.randomUUID();
    }

    const payload = buildFeedbackPayload({
      message: this.message,
      rating: this.rating,
      category: this.category,
      version: this.config.version ?? '',
      project: this.project,
      screenshot: this.screenshot,
      pins: this.annotations.pins,
      metadata: this.metadata,
    });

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
        new CustomEvent('feedback-submitted', { detail: body, bubbles: true, composed: true }),
      );

      this.successTimer = window.setTimeout(() => this.closeWidget(), 1800);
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
  };

  render() {
    return renderWidget({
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
      requireRating: this.config.requireRating ?? false,
      onStartAnnotating: this.startAnnotating,
      onSetTool: (tool) => this.annotations.setTool(tool),
      onUndo: this.annotations.undo,
      onClear: this.annotations.clear,
      onClose: this.closeWidget,
      onReview: this.finishAnnotating,
      onUpdatePinNote: (index, note) => this.annotations.updatePinNote(index, note),
      onRemovePin: (index) => this.annotations.removePin(index),
      onSelectRating: (value) => {
        this.rating = value;
      },
      onSelectCategory: (category) => {
        this.category = category;
      },
      onMessageInput: (value) => {
        this.message = value;
      },
      onSubmit: this.submitFeedback,
    });
  }
}

// Guarded so loading the script twice (e.g. CDN + a local copy) doesn't throw.
if (!customElements.get('feedback-widget')) {
  customElements.define('feedback-widget', FeedbackWidgetElement);
}
