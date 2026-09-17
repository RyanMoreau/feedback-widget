import { z } from 'zod';

export const feedbackPinSchema = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  note: z.string().max(280).optional().default(''),
});

export const feedbackContextSchema = z.object({
  url: z.string().url(),
  referrer: z.string().nullable().optional(),
  viewport: z.string().min(3),
  device: z.string().min(1),
  userAgent: z.string().min(1),
  language: z.string().min(1),
  timestamp: z.string().min(1),
});

export const feedbackSubmissionSchema = z.object({
  message: z.string().trim().min(1).max(5000),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  category: z.string().trim().min(1).max(80).nullable().optional(),
  version: z.string().trim().max(120).optional(),
  project: z.string().trim().max(120).optional(),
  screenshot: z
    .string()
    .startsWith('data:image/')
    .max(12_000_000, 'screenshot exceeds the 12MB limit')
    .nullable()
    .optional(),
  pins: z.array(feedbackPinSchema).max(12).default([]),
  metadata: z.record(z.string(), z.string()).optional(),
  context: feedbackContextSchema,
});

export const feedbackResponseSchema = z.object({
  success: z.literal(true),
  submissionId: z.string(),
  message: z.string(),
});

export const feedbackErrorSchema = z.object({
  success: z.literal(false),
  error: z.string(),
});

export type FeedbackPin = z.infer<typeof feedbackPinSchema>;
export type FeedbackContext = z.infer<typeof feedbackContextSchema>;
export type FeedbackSubmission = z.infer<typeof feedbackSubmissionSchema>;
export type FeedbackResponse = z.infer<typeof feedbackResponseSchema>;
export type FeedbackError = z.infer<typeof feedbackErrorSchema>;
