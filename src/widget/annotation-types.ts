import type { FeedbackPin } from '../lib/feedback/schema';

export type AnnotationTool = 'highlight' | 'draw' | 'pin';
export type WidgetPhase = 'idle' | 'annotate' | 'form';
export type WidgetPosition = 'bottom-right' | 'bottom-left';
export type WidgetSize = 'sm' | 'md' | 'lg';

export type OverlayPoint = { x: number; y: number };
export type HighlightAnnotation = { id: string; x: number; y: number; width: number; height: number };
export type StrokeAnnotation = { id: string; points: OverlayPoint[] };
export type PinAnnotation = FeedbackPin & { id: string };

export type AnnotationHistoryEntry =
  | { kind: 'highlight'; id: string }
  | { kind: 'stroke'; id: string }
  | { kind: 'pin'; id: string };

export type DragMode =
  | 'idle'
  | 'create-highlight'
  | 'move-highlight'
  | 'resize-highlight'
  | 'draw-stroke'
  | 'move-pin'
  | 'move-stroke';
