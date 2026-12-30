import type { FeedbackSubmission } from '../../src/lib/feedback/schema';
import { normalizeFeedbackSubmission } from '../../src/lib/feedback/normalize';
import type { FeedbackConfig } from './config';

async function sendConsole(payload: FeedbackSubmission) {
  const normalized = normalizeFeedbackSubmission(payload);
  console.log('[feedback-widget] submission\n', normalized);
}

async function sendWebhook(payload: FeedbackSubmission, webhookUrl: string) {
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'feedback.submitted',
      payload,
      normalized: normalizeFeedbackSubmission(payload),
    }),
  });
  await response.body?.cancel();
  if (!response.ok) {
    throw new Error(`Feedback webhook returned HTTP ${response.status}`);
  }
}

export async function dispatchFeedback(payload: FeedbackSubmission, config: FeedbackConfig) {
  for (const integration of config.integrations) {
    if (integration === 'console') {
      await sendConsole(payload);
      continue;
    }

    if (integration === 'webhook') {
      if (!config.webhookUrl) {
        throw new Error('FEEDBACK_WEBHOOK_URL is required for the webhook integration.');
      }
      await sendWebhook(payload, config.webhookUrl);
      continue;
    }

    throw new Error(`Unknown feedback integration: ${integration}`);
  }
}
