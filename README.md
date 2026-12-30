# feedback-widget

Embeddable feedback widget for staging and developer environments. One script tag, posts to your endpoint.

## What it does

- adds a circular feedback launcher to the page
- supports screenshot capture and annotations
- validates a shared Zod payload on both client and server
- posts submissions to your endpoint; a reference server that forwards to a webhook is included

## Use it

Drop one script tag on any page and point `api-url` at your endpoint. No install, no build step:

```html
<feedback-widget api-url="https://your-site.com/api/feedback"></feedback-widget>
<script
  type="module"
  src="https://cdn.jsdelivr.net/gh/RyanMoreau/feedback-widget@v0.1.0/dist/feedback-widget.js"
  integrity="sha384-..."
  crossorigin="anonymous"
></script>
```

Each [GitHub release](https://github.com/RyanMoreau/feedback-widget/releases) has the exact snippet with its `integrity` hash filled in. Releases are cut automatically on merge to `main` from conventional commits (`feat` minor, `fix`/`perf`/`refactor` patch, `!` major).

- **Pin an exact version.** Don't use `@latest` or a range: a new release should never reach your site without you choosing it.
- **Keep `integrity`.** The browser refuses the file if it doesn't match the hash, so a modified copy of a version you pinned won't run, even if the CDN or repo is compromised later.
- **Or self-host it.** Download `feedback-widget.js` from a release and serve it yourself.

Bundlers can install it from GitHub instead: `npm i github:RyanMoreau/feedback-widget#v0.1.0`, then `import '@ryanmoreau/feedback-widget'`.

### You bring the endpoint

The widget POSTs JSON to `api-url` and that's it. It holds no secrets, so **don't point it straight at a Slack/Linear/webhook URL**: anything in client-side JS is public. Point it at something you control that forwards submissions on: a serverless function, your own API, or the reference server in `server/`.

- If the endpoint is on another origin, it must answer CORS for your site's origin (allowlist it, don't use `*`).
- The payload is defined by the Zod schema in `src/lib/feedback/schema.ts` (also exported as `@ryanmoreau/feedback-widget/schema` when installed). Use it, or treat it as the spec for a receiver in any language.

## Develop

```bash
bun run dev         # widget + demo server
bun run build       # package + standalone widget (dist/), playground (dist/playground/), API (.output/server/)
bun run build:embed # standalone widget only: dist/feedback-widget.js
bun run typecheck
```

## Verify the widget and API together

```bash
bunx playwright install chromium
bun run test
```

This builds the production API and standalone widget, then exercises real HTTP
submissions, screenshot/pin capture, validation, delivery failures, and idempotent
retries. A local webhook receiver captures synthetic test data; nothing is sent
to third-party services. To also test the Safari engine, install WebKit and run
`TEST_WEBKIT=1 bun run test`. `PLAYWRIGHT_CHANNEL=chrome` uses installed Chrome.

## Where feedback goes

Set `FEEDBACK_INTEGRATIONS=webhook` and point `FEEDBACK_WEBHOOK_URL` at your tracker, a Slack channel, wherever — the reference API forwards each submission there. Leave it unset and it just logs to the console in dev. Add your own destination in `server/utils/integrations.ts`.

## Deploying the reference server

The server in `server/` is a **reference implementation** — it validates the payload and forwards it, nothing more. Before you put it on the public internet, know what it does and doesn't do:

- **The endpoint accepts unauthenticated submissions.** It forwards validated input to the server-configured `FEEDBACK_WEBHOOK_URL`. Keep that destination under operator control; never let a submitted payload choose the destination. Add authentication or other abuse controls if your deployment requires them.
- **No rate limiting.** Add a throttle (e.g. per-IP token bucket) in front of it, or behind a gateway/CDN that does.
- **No CORS headers.** It works same-origin out of the box. To accept the widget from other origins, add an explicit **origin allowlist**. CORS controls browser access; it does not authenticate callers or prevent direct HTTP submissions.
- **Idempotency is in-memory and single-instance.** The dedupe `Map` doesn't survive a restart or span multiple instances; use a shared store (Redis, etc.) if you run more than one.
- The screenshot payload is capped at 12MB and every field is Zod-validated, but you should still deploy behind a body-size limit at your proxy.

## Trigger art

The launcher uses built-in art by default (inlined in the bundle).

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
- `requireRating` — keep Send disabled until a rating is picked, with a hint under the ratings (default `false`)

Methods:

- `open()`
- `close()`
