export interface FeedbackConfig {
  integrations: string[];
  webhookUrl?: string;
}

export function getFeedbackConfig(): FeedbackConfig {
  return {
    integrations: (process.env.FEEDBACK_INTEGRATIONS ?? 'console')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
    webhookUrl: process.env.FEEDBACK_WEBHOOK_URL,
  };
}
