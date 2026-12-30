import { html, nothing, type TemplateResult } from 'lit';
import type { AnnotationTool, PinAnnotation, WidgetPhase } from './annotation-types';

export interface WidgetTemplateProps {
  phase: WidgetPhase;
  disabled: boolean;
  triggerImage: string;
  heading: string;
  description: string;
  tool: AnnotationTool;
  canUndo: boolean;
  success: boolean;
  screenshotLoading: boolean;
  screenshot: string | null;
  pins: PinAnnotation[];
  selectedPinId: string | null;
  rating: number | null;
  category: string | null;
  categoryList: string[];
  message: string;
  error: string;
  isSubmitting: boolean;
  requireRating: boolean;
  onStartAnnotating: () => void;
  onSetTool: (tool: AnnotationTool) => void;
  onUndo: () => void;
  onClear: () => void;
  onClose: () => void;
  onReview: () => void;
  onUpdatePinNote: (index: number, note: string) => void;
  onRemovePin: (index: number) => void;
  onSelectRating: (value: number) => void;
  onSelectCategory: (category: string) => void;
  onMessageInput: (value: string) => void;
  onSubmit: () => void;
}

const RATINGS = [
  { value: 1, emoji: '😠' },
  { value: 2, emoji: '🙁' },
  { value: 3, emoji: '😐' },
  { value: 4, emoji: '🙂' },
  { value: 5, emoji: '😍' },
];

export function renderWidget(props: WidgetTemplateProps): TemplateResult {
  return html`
    ${props.phase !== 'annotate'
      ? html`
          <button
            class="launcher"
            ?disabled=${props.disabled}
            @click=${props.phase === 'idle' ? props.onStartAnnotating : undefined}
            aria-label="Send feedback"
          >
            ${props.triggerImage
              ? html`<img src=${props.triggerImage} alt="Feedback trigger" />`
              : html`<span>FB</span>`}
          </button>
          ${props.phase === 'idle' ? html`<div class="tooltip">Capture feedback</div>` : nothing}
        `
      : nothing}

    ${props.phase === 'annotate'
      ? html`
          <div class="annotate-bar">
            <button type="button" class="tool ${props.tool === 'highlight' ? 'active' : ''}" @click=${() => props.onSetTool('highlight')}>
              <span class="button-content">Highlight <kbd>H</kbd></span>
            </button>
            <button type="button" class="tool ${props.tool === 'draw' ? 'active' : ''}" @click=${() => props.onSetTool('draw')}>
              <span class="button-content">Draw <kbd>D</kbd></span>
            </button>
            <button type="button" class="tool ${props.tool === 'pin' ? 'active' : ''}" @click=${() => props.onSetTool('pin')}>
              <span class="button-content">Pin <kbd>P</kbd></span>
            </button>
            <button type="button" class="secondary" ?disabled=${!props.canUndo} @click=${props.onUndo}>
              <span class="button-content">Undo <kbd>⌘Z</kbd></span>
            </button>
            <button type="button" class="secondary" @click=${props.onClear}>Clear</button>
            <button type="button" class="secondary" @click=${props.onClose}>Cancel</button>
            <button type="button" class="primary" @click=${props.onReview}>
              <span class="button-content">Review <kbd>↵</kbd></span>
            </button>
          </div>
        `
      : nothing}

    <div class="backdrop ${props.phase === 'form' ? 'open' : ''}" @click=${props.onClose}></div>

    <div class="modal ${props.phase === 'form' ? 'open' : ''}">
      ${props.success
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
                  <h2>${props.heading}</h2>
                  <p class="muted">${props.description}</p>
                </div>
                <button type="button" class="close" @click=${props.onClose} aria-label="Close">x</button>
              </div>
              ${props.screenshotLoading
                ? html`<p class="muted" style="margin-top:16px;">Capturing screenshot…</p>`
                : props.screenshot
                  ? html`<div class="preview"><img src=${props.screenshot} alt="Annotated screenshot" /></div>`
                  : nothing}

              ${props.pins.length
                ? html`
                    <div class="pins">
                      ${props.pins.map(
                        (pin, index) => html`
                          <div class="pin-note ${props.selectedPinId === pin.id ? 'selected' : ''}">
                            <span class="pin-badge">${index + 1}</span>
                            <input
                              type="text"
                              .value=${pin.note ?? ''}
                              placeholder="Add a note for this pin"
                              @input=${(event: Event) =>
                                props.onUpdatePinNote(index, (event.target as HTMLInputElement).value)}
                            />
                            <button type="button" class="secondary" @click=${() => props.onRemovePin(index)}>Remove</button>
                          </div>
                        `,
                      )}
                    </div>
                  `
                : nothing}

              <label>How did this feel?</label>
              <div class="rating">
                ${RATINGS.map(
                  (item) => html`
                    <button type="button" class=${props.rating === item.value ? 'active' : ''} @click=${() => props.onSelectRating(item.value)}>
                      ${item.emoji}
                    </button>
                  `,
                )}
              </div>
              ${props.requireRating && props.rating == null
                ? html`<div class="rating-hint">Pick how it felt to send your feedback.</div>`
                : nothing}

              <label>What’s this about?</label>
              <div class="chips">
                ${props.categoryList.map(
                  (category) => html`
                    <button type="button" class="chip ${props.category === category ? 'active' : ''}" @click=${() => props.onSelectCategory(category)}>
                      ${category}
                    </button>
                  `,
                )}
              </div>

              <label for="message">What should we know?</label>
              <textarea
                id="message"
                .value=${props.message}
                placeholder="Describe what happened, what you expected, and why it matters."
                @input=${(event: Event) => props.onMessageInput((event.target as HTMLTextAreaElement).value)}
              ></textarea>

              ${props.error ? html`<div class="error">${props.error}</div>` : nothing}
            </div>

            <div class="footer">
              <button type="button" class="secondary" @click=${props.onClose}>Cancel</button>
              <button type="button" class="primary" ?disabled=${props.isSubmitting || (props.requireRating && props.rating == null)}
                @click=${props.onSubmit}>
                ${props.isSubmitting ? 'Sending…' : 'Send to feedback loop'}
              </button>
            </div>
          `}
    </div>
  `;
}
