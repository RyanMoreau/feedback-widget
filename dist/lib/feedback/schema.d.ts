import { z } from 'zod';
export declare const feedbackPinSchema: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    note: z.ZodDefault<z.ZodOptional<z.ZodString>>;
}, z.core.$strip>;
export declare const feedbackContextSchema: z.ZodObject<{
    url: z.ZodString;
    referrer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    viewport: z.ZodString;
    device: z.ZodString;
    userAgent: z.ZodString;
    language: z.ZodString;
    timestamp: z.ZodString;
}, z.core.$strip>;
export declare const feedbackSubmissionSchema: z.ZodObject<{
    message: z.ZodString;
    rating: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    category: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    version: z.ZodOptional<z.ZodString>;
    project: z.ZodOptional<z.ZodString>;
    screenshot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    pins: z.ZodDefault<z.ZodArray<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
        note: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, z.core.$strip>>>;
    metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    context: z.ZodObject<{
        url: z.ZodString;
        referrer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        viewport: z.ZodString;
        device: z.ZodString;
        userAgent: z.ZodString;
        language: z.ZodString;
        timestamp: z.ZodString;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const feedbackResponseSchema: z.ZodObject<{
    success: z.ZodLiteral<true>;
    submissionId: z.ZodString;
    message: z.ZodString;
}, z.core.$strip>;
export declare const feedbackErrorSchema: z.ZodObject<{
    success: z.ZodLiteral<false>;
    error: z.ZodString;
}, z.core.$strip>;
export type FeedbackPin = z.infer<typeof feedbackPinSchema>;
export type FeedbackContext = z.infer<typeof feedbackContextSchema>;
export type FeedbackSubmission = z.infer<typeof feedbackSubmissionSchema>;
export type FeedbackResponse = z.infer<typeof feedbackResponseSchema>;
export type FeedbackError = z.infer<typeof feedbackErrorSchema>;
