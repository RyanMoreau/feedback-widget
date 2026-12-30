import type { FeedbackPin } from '../lib/feedback/schema';
export type AnnotationTool = 'highlight' | 'draw' | 'pin';
export type WidgetPhase = 'idle' | 'annotate' | 'form';
export type WidgetPosition = 'bottom-right' | 'bottom-left';
export type WidgetSize = 'sm' | 'md' | 'lg';
/** Advanced/tuning options, passed as a JSON `config` attribute. */
export interface WidgetConfig {
    /** Launcher size. Default 'md'. */
    size?: WidgetSize;
    /** Comma-separated feedback categories. */
    categories?: string;
    /** Custom launcher background (CSS value). Falls back to the themed default. */
    launcherBackground?: string;
    /** Version tag attached to submissions. */
    version?: string;
    /** Embed the page's fonts in the screenshot for exact typography. Default false. */
    captureFonts?: boolean;
    /** Screenshot capture resolution multiplier. Default 1. */
    pixelRatio?: number;
    /** Keep Send disabled until a rating is picked. Default false. */
    requireRating?: boolean;
}
export type OverlayPoint = {
    x: number;
    y: number;
};
export type HighlightAnnotation = {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
};
export type StrokeAnnotation = {
    id: string;
    points: OverlayPoint[];
};
export type PinAnnotation = FeedbackPin & {
    id: string;
};
export type AnnotationHistoryEntry = {
    kind: 'highlight';
    id: string;
} | {
    kind: 'stroke';
    id: string;
} | {
    kind: 'pin';
    id: string;
};
export type DragMode = 'idle' | 'create-highlight' | 'move-highlight' | 'resize-highlight' | 'draw-stroke' | 'move-pin' | 'move-stroke';
