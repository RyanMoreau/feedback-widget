# Implementation Plan

## Direction

Use a simple Vite + Nitro app with shared Zod schemas.

This is the cleanest path because:

- frontend and backend live together
- contract sharing is easy
- local iteration is faster
- the project stays small enough to feel OSS-friendly

## Phase 1: Scaffold the Simple App

Goal:
Create one lightweight project that can host both the widget and the feedback endpoint.

Deliverables:

- Vite app scaffold
- Nitro server routes
- shared TypeScript and Zod setup
- local demo page

Tasks:

1. Initialize the repo as a Bun-managed Vite project.
2. Add Nitro for server routes.
3. Create shared feedback schema in one place.
4. Add a simple demo page that loads the widget.

Success criteria:

- one dev command runs the whole project
- frontend and backend import the same schema

## Phase 2: Port the Internal Web Component

Goal:
Bring over the FlowCheck feedback widget behavior with neutral branding.

Deliverables:

- custom element ported from internal source
- annotation flow
- screenshot capture
- typed submission helper
- neutral icon/copy

Tasks:

1. Copy the Lit widget implementation.
2. Rename `fc-feedback` to a neutral element name.
3. Remove FlowCheck-specific visual branding.
4. Point submissions at local Nitro route.
5. Add proper error event emission.

Success criteria:

- widget works end-to-end in the local demo
- screenshot and annotations are included in submissions

## Phase 3: Build the Nitro Feedback Route

Goal:
Receive widget submissions and normalize them for downstream tools.

Deliverables:

- `POST /api/feedback`
- shared schema validation
- simple idempotency utility
- normalized response shape

Tasks:

1. Validate request body with shared Zod schema.
2. Read and apply `Idempotency-Key`.
3. Add in-memory TTL dedupe.
4. Return stable JSON success/error responses.

Success criteria:

- invalid payloads fail clearly
- duplicate retries do not create duplicate downstream actions

## Phase 4: Make Linear the Interesting Part

Goal:
Turn the widget into a better developer/QA bridge by feeding Linear well.

Deliverables:

- Linear integration adapter
- payload-to-issue formatter
- optional screenshot upload
- env-based configuration

Tasks:

1. Create a small integration interface.
2. Implement console integration first.
3. Implement Linear issue creation.
4. Attach context, metadata, and screenshot details to issues.
5. Add generic webhook forwarding as a fallback adapter.

Success criteria:

- a staging user can submit feedback and produce a useful Linear issue
- issue contents are good enough for engineering triage without extra cleanup

## What We Are Intentionally Skipping

- Docker
- health endpoints
- database persistence
- full auth model
- production hosting complexity

## Suggested Technical Choices

- runtime: Bun
- frontend: Vite + Lit
- server: Nitro
- validation: Zod
- test strategy: typecheck plus a few focused unit tests

## Main Risks

- screenshot capture can fail on pages with cross-origin assets
- Linear screenshot upload is the trickiest part of the first integration
- privacy expectations around screenshots need clear docs even in staging/dev

## Recommended Build Order

1. Scaffold Vite + Nitro.
2. Add shared Zod contract.
3. Port the widget.
4. Wire it to local Nitro endpoint.
5. Add idempotency.
6. Add Linear integration.
7. Write concise docs.

## My Recommendation

The most compelling v0.1 is not a general-purpose feedback server.

It is a lightweight "embedded QA to Linear" workflow:

- users annotate directly in the product
- developers get better issue context immediately
- teams can adapt it later through webhook adapters
