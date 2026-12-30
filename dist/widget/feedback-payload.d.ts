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
export declare function buildFeedbackPayload(input: FeedbackPayloadInput): FeedbackSubmission;
