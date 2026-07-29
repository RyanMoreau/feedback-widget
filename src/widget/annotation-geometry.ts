import type {
  HighlightAnnotation,
  OverlayPoint,
  PinAnnotation,
  StrokeAnnotation,
} from './annotation-types';

export type Rect = { x: number; y: number; width: number; height: number };

export function getResizeHandleBounds(highlight: HighlightAnnotation): Rect {
  const handleSize = 16;
  return {
    x: highlight.x + highlight.width - handleSize / 2,
    y: highlight.y + highlight.height - handleSize / 2,
    width: handleSize,
    height: handleSize,
  };
}

export function isPointInRect(point: OverlayPoint, rect: Rect): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

export function findHighlightAt(
  highlights: HighlightAnnotation[],
  point: OverlayPoint,
): HighlightAnnotation | null {
  return [...highlights].reverse().find((highlight) => isPointInRect(point, highlight)) ?? null;
}

export function findPinAt(pins: PinAnnotation[], point: OverlayPoint): PinAnnotation | null {
  return (
    [...pins].reverse().find((pin) => {
      const x = (pin.x / 100) * window.innerWidth;
      const y = (pin.y / 100) * window.innerHeight;
      return Math.hypot(point.x - x, point.y - y) <= 18;
    }) ?? null
  );
}

export function distanceToSegment(
  point: OverlayPoint,
  start: OverlayPoint,
  end: OverlayPoint,
): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0) return Math.hypot(point.x - start.x, point.y - start.y);

  const t = Math.max(
    0,
    Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy)),
  );
  const projection = { x: start.x + t * dx, y: start.y + t * dy };
  return Math.hypot(point.x - projection.x, point.y - projection.y);
}

export function findStrokeAt(
  strokes: StrokeAnnotation[],
  point: OverlayPoint,
): StrokeAnnotation | null {
  return (
    [...strokes].reverse().find((stroke) => {
      for (let index = 1; index < stroke.points.length; index += 1) {
        if (distanceToSegment(point, stroke.points[index - 1], stroke.points[index]) <= 8) {
          return true;
        }
      }
      return false;
    }) ?? null
  );
}
