# OSS Feedback Widget Spec

## Goal

Build a simple OSS project that turns product feedback into a more native part of the developer and QA workflow.

The core idea is:

- an embeddable web component for in-app feedback
- screenshot capture and annotation
- a lightweight server endpoint
- shared contracts between frontend and backend
- integrations that turn submissions into actionable issues inside tools like Linear

This should feel lightweight, hackable, and staging/dev friendly rather than production-platform heavy.

## Recommended Architecture

Use a single Vite + Nitro project instead of a split widget/server monorepo.

Why this is the better fit:

- shared Zod schemas are trivial
- one package keeps the OSS story simpler
- Nitro gives us lightweight server routes without extra ceremony
- Vite is a natural fit for the widget build and local demo flow
- this avoids over-engineering for a tool that mainly lives in staging/dev

## Source of Truth Reviewed

The internal reference implementation lives in:

- `/Users/ryanmoreau/Work/FlowCheck/core/packages/feedback-widget`
- `/Users/ryanmoreau/Work/FlowCheck/core/packages/backboard/src/routes/webhooks/post.feedback.ts`

The current internal widget already provides the right interaction model:

- Lit web component
- annotation tools: highlight, draw, pin
- screenshot capture via `html-to-image`
- POST to a configurable endpoint
- `Idempotency-Key` header support
- rich browser context payload

The OSS version should preserve that behavior while removing FlowCheck-specific branding and infrastructure assumptions.

## Product Shape

This repo should become one simple project with:

1. a reusable widget package or source module
2. a Nitro server API
3. one or two local demo surfaces
4. shared contracts and integration adapters

## Proposed Repository Structure

```text
feedback-widget/
  src/
    widget/
      index.ts
      types.ts
      schema.ts
      components/
        feedback-widget/
          index.ts
          styles.ts
    lib/
      feedback/
        schema.ts
        normalize.ts
        integrations/
          linear.ts
          webhook.ts
          console.ts
  server/
    api/
      feedback.post.ts
    utils/
      idempotency.ts
      config.ts
  playground/
    vanilla/
    react/
  public/
  package.json
  tsconfig.json
  vite.config.ts
  nitro.config.ts
  README.md
```

## Why Shared Zod Matters

The main benefit of Vite + Nitro here is the contract model.

We should define one shared schema for:

- frontend payload validation
- backend request validation
- integration normalization
- typed events and examples

That schema should live in one place, likely:

- `src/lib/feedback/schema.ts`

## Widget Spec

### Public API

Custom element name:

- `feedback-widget`

Primary props/attributes:

- `api-url`
- `categories`
- `heading`
- `description`
- `version`
- `project`
- `metadata`

Recommended defaults:

- `api-url="/api/feedback"`
- `categories="Bug,Feature request,Usability,Performance,Other"`
- neutral copy and branding

### Events

- `feedback-submitted`
- `feedback-error`
- `feedback-opened`
- `feedback-closed`

### UX Flow

1. User clicks the feedback trigger.
2. Widget enters annotation mode.
3. User can highlight, draw, pin, clear, or skip.
4. Widget captures the page screenshot.
5. User adds message and optional rating/category.
6. Widget submits to Nitro route.
7. Server forwards the submission to configured integrations.

## Shared Feedback Contract

Proposed payload:

```json
{
  "message": "Search results overlap the filters panel on iPad.",
  "rating": 2,
  "category": "Bug",
  "version": "1.4.2",
  "project": "acme-dashboard",
  "pins": [
    { "x": 42.1, "y": 28.3, "note": "Overlap starts here" }
  ],
  "screenshot": "data:image/jpeg;base64,...",
  "metadata": {
    "tenantId": "acme",
    "routeName": "search"
  },
  "context": {
    "url": "https://app.example.com/search",
    "referrer": "https://app.example.com/home",
    "viewport": "1366x768",
    "device": "desktop",
    "userAgent": "...",
    "language": "en-CA",
    "timestamp": "2026-04-06T17:00:00.000Z"
  }
}
```

Validation rules:

- `message` required
- `rating` optional, 1-5
- `category` optional
- `project` optional
- `pins` optional
- `screenshot` optional data URL
- `metadata` optional record
- `context` optional object

## Nitro Server Spec

### Endpoint

Single main route:

- `POST /api/feedback`

This route should:

- validate the request against the shared Zod schema
- read `Idempotency-Key`
- dedupe simple retries
- normalize the payload
- dispatch to integrations
- return a small success/error response

### What We Do Not Need

For this project, we should explicitly skip:

- Docker
- health check endpoints
- database-backed persistence in v1
- multi-environment infra complexity
- production-style operational surface area

## Idempotency

Keep it intentionally lightweight.

Recommended v1 behavior:

- if `Idempotency-Key` exists, use a memory TTL map to dedupe retries
- if the same request is in flight, return `409`
- if it already completed, return the previous success payload
- if the header is missing, still accept the request

This preserves the good part of the internal pattern without introducing real infra.

## Integration Model

The most important product idea is not just "submit feedback", but "embed issue creation into the QA loop".

That means integrations are a core part of the experience, not an afterthought.

### Phase 1 Integrations

- `console`
  for local development
- `linear`
  primary target for staging and QA workflows
- `webhook`
  escape hatch for custom downstream automation

### Linear as the First-Class Experience

The project should make Linear feel like an embedded extension of the product surface.

That means the Linear integration should:

- create a well-formatted issue from the widget payload
- include screenshot context when available
- include page URL, version, and environment context
- map category/rating to labels or priority where possible
- feel tailored for QA and developer triage

The framing here is important:

- not "here is a generic form that can post somewhere"
- but "here is a dev/QA feedback rail that feeds directly into issue management"

## OSS Changes vs Internal Widget

- rename `fc-feedback` to a neutral tag
- remove FlowCheck-specific iconography
- remove private package dependencies
- keep the interaction model nearly intact
- use shared Zod contracts instead of disconnected frontend/backend shapes
- optimize for staging/dev usage

## Developer Experience

The local workflow should be very small:

- `bun install`
- `bun run dev`
- open the local playground
- submit feedback into the local Nitro route

Optional scripts:

- `bun run build`
- `bun run typecheck`

## Documentation Requirements

Keep docs focused and practical:

- quick start
- configuration
- Linear setup
- privacy notes for screenshots
- embedding in vanilla and React apps

## Recommendation

For v0.1:

- use Vite + Nitro
- keep a single repo/package setup
- preserve the internal widget UX
- use one shared Zod contract
- support `console`, `linear`, and `webhook`
- skip Docker, health checks, and databases

That gives you the most interesting version of the product with the least ceremony.
