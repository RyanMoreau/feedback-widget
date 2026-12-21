import { defineEventHandler, getHeader, readBody, setResponseStatus } from 'h3';
import { feedbackSubmissionSchema, feedbackErrorSchema, feedbackResponseSchema } from '../../src/lib/feedback/schema';
import { beginIdempotentRequest, completeIdempotentRequest, getIdempotencyEntry, failIdempotentRequest } from '../utils/idempotency';
import { dispatchFeedback } from '../utils/integrations';
import { getFeedbackConfig } from '../utils/config';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = feedbackSubmissionSchema.safeParse(body);

  if (!parsed.success) {
    setResponseStatus(event, 400);
    return feedbackErrorSchema.parse({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid feedback payload.',
    });
  }

  const idempotencyKey = getHeader(event, 'idempotency-key');
  if (idempotencyKey) {
    const existing = getIdempotencyEntry(idempotencyKey);
    if (existing?.status === 'pending') {
      setResponseStatus(event, 409);
      return feedbackErrorSchema.parse({
        success: false,
        error: 'A matching feedback submission is already being processed.',
      });
    }

    if (existing?.status === 'complete') {
      return feedbackResponseSchema.parse(existing.payload);
    }

    beginIdempotentRequest(idempotencyKey);
  }

  try {
    await dispatchFeedback(parsed.data, getFeedbackConfig());

    const successPayload = feedbackResponseSchema.parse({
      success: true,
      submissionId: crypto.randomUUID(),
      message: 'Feedback received',
    });

    if (idempotencyKey) {
      completeIdempotentRequest(idempotencyKey, successPayload);
    }

    return successPayload;
  } catch (error) {
    if (idempotencyKey) failIdempotentRequest(idempotencyKey);
    // Log the detail server-side; return a generic message so internal
    // details (webhook URL, DNS/connection errors) never reach the client.
    console.error('[feedback-widget] submission failed', error);
    setResponseStatus(event, 500);
    return feedbackErrorSchema.parse({
      success: false,
      error: 'Feedback delivery failed.',
    });
  }
});
