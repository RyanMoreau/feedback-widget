import type { FeedbackSubmission } from '../lib/feedback/schema';
import type { PinAnnotation } from './annotation-types';

export interface FeedbackPayloadInput {
  message: string;
  rating: number | null;
  category: string | null;
  version: string;
  project: string;
  screenshot: string | null;
  pins: PinAnnotation[];
  metadata: Record<string, string>;
}

/** Assemble the full submission payload, including page/browser context. */
export function buildFeedbackPayload(input: FeedbackPayloadInput): FeedbackSubmission {
  return {
    message: input.message.trim(),
    rating: input.rating,
    category: input.category,
    version: input.version || undefined,
    project: input.project || undefined,
    screenshot: input.screenshot,
    pins: input.pins,
    metadata: input.metadata,
    context: {
      url: window.location.href,
      referrer: document.referrer || null,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      device: /Mobi|Android/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
      userAgent: navigator.userAgent,
      language: navigator.language,
      timestamp: new Date().toISOString(),
    },
  };
}
