export interface FeedbackConfig {
  integrations: string[];
  linearApiKey?: string;
  linearTeamId?: string;
  linearLabelIds: string[];
  webhookUrl?: string;
}

export function getFeedbackConfig(): FeedbackConfig {
  return {
    integrations: (process.env.FEEDBACK_INTEGRATIONS ?? 'console')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
    linearApiKey: process.env.LINEAR_API_KEY,
    linearTeamId: process.env.LINEAR_TEAM_ID,
    linearLabelIds: (process.env.LINEAR_LABEL_IDS ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
    webhookUrl: process.env.FEEDBACK_WEBHOOK_URL,
  };
}
