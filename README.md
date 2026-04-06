# feedback-widget

Lightweight Vite + Nitro feedback capture flow for staging and developer environments.

## What it does

- adds a circular feedback launcher to the page
- supports screenshot capture and annotations
- validates a shared Zod payload on both client and server
- forwards submissions to `console`, `linear`, or `webhook` integrations

## Scripts

```bash
bun install
bun run dev
bun run typecheck
bun run build:package
```

## Packaging

This repo ships as a packageable web component plus shared schema exports.

```ts
import 'feedback-widget';
import { feedbackSubmissionSchema, type FeedbackSubmission } from 'feedback-widget/schema';
```

Host apps can use the widget and point `api-url` at their own backend. The bundled Nitro server in this repo is only a reference/demo integration path.

## Linear setup

Set these env vars before running the Nitro server:

```bash
export FEEDBACK_INTEGRATIONS=linear
export LINEAR_API_KEY=lin_api_key
export LINEAR_TEAM_ID=team_id
export LINEAR_LABEL_IDS=label_one,label_two
```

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
- `position="bottom-right|bottom-left"`
- `accent-color`
- `trigger-image`
- `disabled`
- `screenshot-enabled`
- `metadata='{"environment":"staging"}'`

Methods:

- `open()`
- `close()`
