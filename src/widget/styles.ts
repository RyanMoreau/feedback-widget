import { css } from 'lit';

export const feedbackWidgetStyles = css`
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
`;
