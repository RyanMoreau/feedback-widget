import type { HighlightAnnotation, OverlayPoint, PinAnnotation, StrokeAnnotation } from './annotation-types';
export type Rect = {
    x: number;
    y: number;
    width: number;
    height: number;
};
export declare function getResizeHandleBounds(highlight: HighlightAnnotation): Rect;
export declare function isPointInRect(point: OverlayPoint, rect: Rect): boolean;
export declare function findHighlightAt(highlights: HighlightAnnotation[], point: OverlayPoint): HighlightAnnotation | null;
export declare function findPinAt(pins: PinAnnotation[], point: OverlayPoint): PinAnnotation | null;
export declare function distanceToSegment(point: OverlayPoint, start: OverlayPoint, end: OverlayPoint): number;
export declare function findStrokeAt(strokes: StrokeAnnotation[], point: OverlayPoint): StrokeAnnotation | null;
