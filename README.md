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

## Deploying the reference server

The server in `server/` is a **reference implementation** — it validates the payload and forwards it, nothing more. Before you put it on the public internet, know what it does and doesn't do:

- **It reflects arbitrary public input to your webhook.** The endpoint is unauthenticated by design (anyone embedding the widget can POST), and it forwards each submission to `FEEDBACK_WEBHOOK_URL`. Point that at a destination you trust — never at an internal/metadata address (`169.254.169.254`, `localhost`, private ranges), or you've built an SSRF relay.
- **No rate limiting.** Add a throttle (e.g. per-IP token bucket) in front of it, or behind a gateway/CDN that does.
- **No CORS headers.** It works same-origin out of the box. To accept the widget from other origins, add an explicit **origin allowlist** — do not blanket `Access-Control-Allow-Origin: *`, which turns it into an open relay to your webhook.
- **Idempotency is in-memory and single-instance.** The dedupe `Map` doesn't survive a restart or span multiple instances; use a shared store (Redis, etc.) if you run more than one.
- The screenshot payload is capped at 12MB and every field is Zod-validated, but you should still deploy behind a body-size limit at your proxy.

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

Core attributes:

- `api-url`
- `heading`
- `description`
- `project`
- `position="bottom-right|bottom-left"`
- `accent-color`
- `trigger-image`
- `disabled`
- `screenshot-enabled`
- `metadata='{"environment":"staging"}'`

Advanced tuning is grouped under a single JSON `config` attribute so the
everyday API stays flat:

```html
<feedback-widget
  config='{"size":"lg","categories":"Bug,Idea","version":"1.2.0","captureFonts":true,"pixelRatio":2}'
></feedback-widget>
```

`config` keys:

- `size` — `"sm" | "md" | "lg"` (default `"md"`)
- `categories` — comma-separated list (default `Bug,Feature request,Usability,Performance,Other`)
- `launcherBackground` — CSS value for the launcher background
- `version` — tag attached to submissions
- `captureFonts` — embed the page's fonts in the screenshot for exact typography (default `false`; fetches font files, so enable only on sites you control)
- `pixelRatio` — screenshot resolution multiplier (default `1`)

Methods:

- `open()`
- `close()`
