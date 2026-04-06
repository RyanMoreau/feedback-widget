import type { FeedbackSubmission } from './schema';

export interface NormalizedFeedback {
  title: string;
  summary: string;
  body: string;
  payload: FeedbackSubmission;
}

function ratingLabel(rating: number | null | undefined): string {
  if (!rating) return 'Unrated';
  return `${rating}/5`;
}

export function normalizeFeedbackSubmission(
  payload: FeedbackSubmission,
): NormalizedFeedback {
  const firstLine = payload.message.split('\n').find(Boolean)?.trim() ?? 'New feedback';
  const titleBits = [
    payload.project?.trim(),
    payload.category?.trim(),
    firstLine.slice(0, 72),
  ].filter(Boolean);

  const title = titleBits.join(' · ');
  const summary = `${payload.category ?? 'General'} | ${ratingLabel(payload.rating)} | ${payload.context.url}`;

  const bodyLines = [
    `Message:`,
    payload.message,
    '',
    `Category: ${payload.category ?? 'N/A'}`,
    `Rating: ${ratingLabel(payload.rating)}`,
    `Project: ${payload.project ?? 'N/A'}`,
    `Version: ${payload.version ?? 'N/A'}`,
    `URL: ${payload.context.url}`,
    `Referrer: ${payload.context.referrer ?? 'N/A'}`,
    `Viewport: ${payload.context.viewport}`,
    `Device: ${payload.context.device}`,
    `Language: ${payload.context.language}`,
    `Submitted at: ${payload.context.timestamp}`,
  ];

  if (payload.pins.length) {
    bodyLines.push('', 'Pins:');
    payload.pins.forEach((pin, index) => {
      bodyLines.push(
        `${index + 1}. (${pin.x.toFixed(1)}%, ${pin.y.toFixed(1)}%) ${pin.note || 'No note'}`,
      );
    });
  }

  if (payload.metadata && Object.keys(payload.metadata).length) {
    bodyLines.push('', 'Metadata:');
    Object.entries(payload.metadata).forEach(([key, value]) => {
      bodyLines.push(`- ${key}: ${value}`);
    });
  }

  if (payload.screenshot) {
    bodyLines.push('', 'Screenshot: attached as data URL or handled by downstream integration.');
  }

  return {
    title: title || 'New feedback submission',
    summary,
    body: bodyLines.join('\n'),
    payload,
  };
}
