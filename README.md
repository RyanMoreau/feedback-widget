# feedback-widget

Lightweight Vite + Nitro feedback capture flow for staging and developer environments.

## What it does

- adds a circular feedback launcher to the page
- supports screenshot capture and annotations
- validates a shared Zod payload on both client and server
- forwards submissions to a webhook — point it wherever your team already looks

## Use it — fork and own

This isn't published to npm. Clone or fork it, build, and host the compiled widget however you like.

```bash
bun install
bun run build      # builds the widget, the demo client, and the server
```

Drop the built widget onto any page and point it at an endpoint:

```html
<feedback-widget api-url="/api/feedback"></feedback-widget>
<script type="module" src="/feedback-widget.js"></script>
```

Point `api-url` at whatever collects your feedback. This repo ships a simple API as a reference — use it, or wire your own. The shared Zod schema validates the payload on both client and server; copy it into your backend if you want the same guarantees.

## Develop

```bash
bun run dev         # widget + demo server
bun run typecheck
```

## Where feedback goes

Set `FEEDBACK_INTEGRATIONS=webhook` and point `FEEDBACK_WEBHOOK_URL` at your tracker, a Slack channel, wherever — the reference API forwards each submission there. Leave it unset and it just logs to the console in dev. Add your own destination in `server/utils/integrations.ts`.

## Trigger art

The launcher image is currently read from `/trigger-art.svg`.

If you want to replace it with your own circular art:

1. Add the file to `public/`
2. Point `trigger-image` at the new path

Example:

```html
<feedback-widget trigger-image="/my-circle-art.png"></feedback-widget>
```

## Component API

Attributes and properties:

- `api-url`
- `categories`
- `heading`
- `description`
- `version`
- `project`
- `size="sm|md|lg"`
- `position="bottom-right|bottom-left"`
- `accent-color`
- `trigger-image`
- `disabled`
- `screenshot-enabled`
- `metadata='{"environment":"staging"}'`

Methods:

- `open()`
- `close()`
