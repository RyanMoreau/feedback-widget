import type { FeedbackSubmission } from './schema';
export interface NormalizedFeedback {
    title: string;
    summary: string;
    body: string;
    payload: FeedbackSubmission;
}
export declare function normalizeFeedbackSubmission(payload: FeedbackSubmission): NormalizedFeedback;
