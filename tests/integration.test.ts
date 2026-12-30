import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { chromium, webkit } from 'playwright';

// Real production API + standalone widget. The only delivery destination is a
// loopback receiver owned by this test; no third-party feedback is sent.
const deliveries: any[] = [];
let hookStatus = 200;
let hookDelay = 0;
let apiOrigin = '';
let receiver: ReturnType<typeof Bun.serve>;
let app: ReturnType<typeof Bun.serve>;
let apiProcess: ReturnType<typeof Bun.spawn>;

const fixtureHTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{font:18px sans-serif;margin:24px;background:#edf3fa}main{max-width:700px;padding:28px;background:white;border:2px solid #678}</style></head>
<body><main><h1>Widget integration fixture</h1><p id="annotate">This is synthetic content for screenshot and annotation testing.</p></main>
<feedback-widget api-url="/api/feedback" heading="Integration feedback" project="oss-integration"></feedback-widget>
<script type="module" src="/feedback-widget.js"></script></body></html>`;

beforeAll(async () => {
  receiver = Bun.serve({ hostname: '127.0.0.1', port: 0, async fetch(request) {
    deliveries.push(await request.json());
    if (hookDelay) await Bun.sleep(hookDelay);
    return Response.json({ received: hookStatus < 400 }, { status: hookStatus });
  }});
  const reservation = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response() });
  const apiPort = reservation.port;
  reservation.stop(true);
  apiOrigin = `http://127.0.0.1:${apiPort}`;
  apiProcess = Bun.spawn(['node', '.output/server/index.mjs'], {
    cwd: process.cwd(), stdout: 'inherit', stderr: 'inherit',
    env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: String(apiPort),
      FEEDBACK_INTEGRATIONS: 'webhook', FEEDBACK_WEBHOOK_URL: `http://127.0.0.1:${receiver.port}/hook` }
  });
  const deadline = Date.now() + 15000;
  while (true) {
    try { await fetch(apiOrigin); break; } catch {
      if (Date.now() >= deadline || apiProcess.exitCode !== null) throw new Error('Reference API did not start');
      await Bun.sleep(100);
    }
  }
  app = Bun.serve({ hostname: '127.0.0.1', port: 0, async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === '/api/feedback') {
      const headers = new Headers(request.headers); headers.delete('host');
      return fetch(apiOrigin + path, { method: request.method, headers,
        body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer() });
    }
    if (path === '/feedback-widget.js') return new Response(Bun.file('dist/feedback-widget.js'));
    if (path === '/trigger-art.svg') return new Response(Bun.file('public/trigger-art.svg'));
    if (path === '/') return new Response(fixtureHTML, { headers: { 'Content-Type': 'text/html' } });
    return new Response('Not found', { status: 404 });
  }});
}, 20000);

beforeEach(() => { deliveries.length = 0; hookStatus = 200; hookDelay = 0; });
afterAll(async () => {
  app?.stop(true); receiver?.stop(true);
  if (apiProcess && apiProcess.exitCode === null) {
    apiProcess.kill();
    await Promise.race([apiProcess.exited, Bun.sleep(2000)]);
    if (apiProcess.exitCode === null) apiProcess.kill('SIGKILL');
  }
});

function payload(message = 'Synthetic integration test') {
  return { message, category: 'Bug', rating: 3, project: 'oss-integration', pins: [],
    context: { url: 'http://example.test/fixture', viewport: '1280x800', device: 'desktop',
      userAgent: 'integration-test', language: 'en', timestamp: new Date().toISOString() } };
}
function post(body: unknown, key = crypto.randomUUID()) {
  return fetch(apiOrigin + '/api/feedback', { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body) });
}

test('valid API submission reaches the webhook; retry returns the same receipt', async () => {
  const key = crypto.randomUUID();
  const first = await post(payload(), key);
  expect(first.status).toBe(200);
  const receipt = await first.json();
  expect(receipt.success).toBe(true);
  expect(typeof receipt.submissionId).toBe('string');
  expect(deliveries.length).toBe(1);
  expect(deliveries[0].type).toBe('feedback.submitted');
  expect(deliveries[0].payload.message).toBe('Synthetic integration test');
  expect(deliveries[0].normalized).toBeDefined();
  expect(await (await post(payload(), key)).json()).toEqual(receipt);
  expect(deliveries.length).toBe(1);
});

test('invalid content and oversized screenshots are rejected without delivery', async () => {
  expect((await post({ ...payload(), message: '' })).status).toBe(400);
  const response = await post({ ...payload(), screenshot: 'data:image/png;base64,' + 'A'.repeat(12_000_001) });
  expect([400, 413]).toContain(response.status);
  expect(deliveries.length).toBe(0);
});

test('concurrent requests with one idempotency key do not double-deliver', async () => {
  hookDelay = 250;
  const key = crypto.randomUUID();
  const pending = post(payload('Concurrent request'), key);
  const deadline = Date.now() + 2000;
  while (!deliveries.length) {
    if (Date.now() > deadline) throw new Error('Pending request did not reach the webhook');
    await Bun.sleep(10);
  }
  expect((await post(payload('Concurrent request'), key)).status).toBe(409);
  expect((await pending).status).toBe(200);
  expect(deliveries.length).toBe(1);
});

test('failed webhook delivery returns a generic error and permits retry', async () => {
  hookStatus = 503;
  const key = crypto.randomUUID();
  const failed = await post(payload('Retry after failure'), key);
  expect(failed.status).toBe(500);
  const error = await failed.json();
  expect(error.success).toBe(false);
  expect(error.error).toBe('Feedback delivery failed.');
  hookStatus = 200;
  expect((await post(payload('Retry after failure'), key)).status).toBe(200);
  expect(deliveries.length).toBe(2);
});

for (const [name, browserType] of Object.entries(process.env.TEST_WEBKIT === '1' ? { chromium, webkit } : { chromium })) {
  for (const width of [1280, 390]) {
    test(`${name} ${width}px: annotate, capture screenshot, submit through real API and webhook`, async () => {
      const browser = await browserType.launch({ headless: true,
        ...(name === 'chromium' && process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) });
      try {
        const page = await browser.newPage({ viewport: { width, height: 844 },
          ...(width < 760 ? { isMobile: true, hasTouch: true } : {}) });
        await page.goto(`http://127.0.0.1:${app.port}`);
        await page.waitForFunction(() => customElements.get('feedback-widget'));
        const widget = page.locator('feedback-widget');
        await widget.getByRole('button', { name: 'Send feedback', exact: true }).click();
        await widget.getByRole('button', { name: /^Pin/ }).click();
        const target = await page.locator('#annotate').boundingBox();
        if (!target) throw new Error('Fixture annotation target is missing');
        const x = target.x + target.width / 2, y = target.y + target.height / 2;
        if (width < 760) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
        await widget.getByRole('button', { name: /^Review/ }).click();
        await widget.getByRole('img', { name: 'Annotated screenshot' }).waitFor();
        await widget.getByPlaceholder('Add a note for this pin').fill('Synthetic annotation note');
        await widget.locator('textarea').fill(`Widget/API smoke test: ${name} ${width}`);
        await widget.getByRole('button', { name: 'Bug', exact: true }).click();
        const responsePromise = page.waitForResponse(r => r.url().endsWith('/api/feedback') && r.request().method() === 'POST');
        await widget.getByRole('button', { name: 'Send to feedback loop', exact: true }).click();
        const response = await responsePromise;
        expect(response.status()).toBe(200);
        expect((await response.json()).success).toBe(true);
        expect(deliveries.length).toBe(1);
        const sent = deliveries[0].payload;
        expect(sent.message).toBe(`Widget/API smoke test: ${name} ${width}`);
        expect(sent.project).toBe('oss-integration');
        expect(sent.category).toBe('Bug');
        expect(sent.screenshot.startsWith('data:image/')).toBe(true);
        expect(sent.screenshot.length).toBeGreaterThan(100);
        expect(sent.pins.length).toBe(1);
        expect(sent.pins[0].note).toBe('Synthetic annotation note');
        expect(sent.context.url).toBe(`http://127.0.0.1:${app.port}/`);
        await widget.getByRole('heading', { name: 'Feedback sent', exact: true }).waitFor();
      } finally { await browser.close(); }
    }, 45000);
  }
}

test('requireRating keeps Send disabled until a rating is picked', async () => {
  const browser = await chromium.launch({ headless: true,
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 844 } });
    await page.goto(`http://127.0.0.1:${app.port}`);
    await page.waitForFunction(() => customElements.get('feedback-widget'));
    await page.evaluate(() => document.querySelector('feedback-widget')!.setAttribute('config', '{"requireRating":true}'));
    const widget = page.locator('feedback-widget');
    await widget.getByRole('button', { name: 'Send feedback', exact: true }).click();
    await widget.getByRole('button', { name: /^Review/ }).click();
    await widget.locator('textarea').fill('Rating required');
    const send = widget.getByRole('button', { name: 'Send to feedback loop', exact: true });
    expect(await send.isDisabled()).toBe(true);
    await widget.getByText('Pick how it felt to send your feedback.').waitFor();
    await widget.getByRole('button', { name: '😐', exact: true }).click();
    expect(await send.isDisabled()).toBe(false);
    expect(await widget.getByText('Pick how it felt to send your feedback.').count()).toBe(0);
    await send.click();
    await widget.getByRole('heading', { name: 'Feedback sent', exact: true }).waitFor();
    expect(deliveries.length).toBe(1);
    expect(deliveries[0].payload.rating).toBe(3);
  } finally { await browser.close(); }
}, 45000);
