import type { HighlightAnnotation, OverlayPoint, PinAnnotation, StrokeAnnotation } from './annotation-types';
export type OverlayScene = {
    highlights: HighlightAnnotation[];
    previewHighlight: HighlightAnnotation | null;
    strokes: StrokeAnnotation[];
    activeStrokePoints: OverlayPoint[];
    pins: PinAnnotation[];
    selectedHighlightId: string | null;
    selectedStrokeId: string | null;
    selectedPinId: string | null;
    accentColor: string;
};
export declare function drawHighlight(ctx: CanvasRenderingContext2D, highlight: HighlightAnnotation, selected: boolean, accentColor: string): void;
export declare function drawStroke(ctx: CanvasRenderingContext2D, points: OverlayPoint[], selected: boolean, accentColor: string): void;
export declare function drawPins(ctx: CanvasRenderingContext2D, pins: PinAnnotation[], selectedPinId: string | null, accentColor: string): void;
export declare function renderOverlay(ctx: CanvasRenderingContext2D, scene: OverlayScene): void;
