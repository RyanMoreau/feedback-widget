import {
  findHighlightAt,
  findPinAt,
  findStrokeAt,
  getResizeHandleBounds,
  isPointInRect,
} from './annotation-geometry';
import { renderOverlay } from './overlay-renderer';
import type {
  AnnotationHistoryEntry,
  AnnotationTool,
  DragMode,
  HighlightAnnotation,
  OverlayPoint,
  PinAnnotation,
  StrokeAnnotation,
} from './annotation-types';

export interface AnnotationHost {
  requestUpdate(): void;
  readonly accentColorValue: string;
  finishAnnotating(): void;
}

/**
 * Owns the full-viewport annotation overlay: the canvas, the highlight/draw/pin
 * tools, selection, undo history, and pointer/keyboard interaction. The host
 * reads `tool`, `pins`, `canUndo`, and `selectedPinId` for its render and is
 * asked to re-render via `host.requestUpdate()` when those change.
 */
export class AnnotationController {
  tool: AnnotationTool = 'highlight';
  pins: PinAnnotation[] = [];
  hasAnnotations = false;
  canUndo = false;
  selectedPinId: string | null = null;

  private overlayCanvas: HTMLCanvasElement | null = null;
  private overlayRatio = 1;
  private drawing = false;
  private highlights: HighlightAnnotation[] = [];
  private strokes: StrokeAnnotation[] = [];
  private history: AnnotationHistoryEntry[] = [];
  private selectedHighlightId: string | null = null;
  private selectedStrokeId: string | null = null;
  private dragMode: DragMode = 'idle';
  private dragAnchor: OverlayPoint | null = null;
  private activeStrokePoints: OverlayPoint[] = [];
  private previewHighlight: HighlightAnnotation | null = null;

  constructor(private readonly host: AnnotationHost) {}

  getOverlayCanvas(): HTMLCanvasElement | null {
    return this.overlayCanvas;
  }

  private get accentColor(): string {
    return this.host.accentColorValue;
  }

  private get selectedHighlight(): HighlightAnnotation | null {
    return this.highlights.find((highlight) => highlight.id === this.selectedHighlightId) ?? null;
  }

  private get selectedStroke(): StrokeAnnotation | null {
    return this.strokes.find((stroke) => stroke.id === this.selectedStrokeId) ?? null;
  }

  /** Create the overlay and start listening for annotation keyboard shortcuts. */
  start() {
    this.createOverlay();
    window.addEventListener('keydown', this.onWindowKeyDown);
  }

  /** Tear down the overlay and its keyboard shortcuts. */
  stop() {
    window.removeEventListener('keydown', this.onWindowKeyDown);
    this.removeOverlay();
  }

  reset() {
    this.tool = 'highlight';
    this.pins = [];
    this.hasAnnotations = false;
    this.canUndo = false;
    this.selectedPinId = null;
    this.highlights = [];
    this.strokes = [];
    this.history = [];
    this.selectedHighlightId = null;
    this.selectedStrokeId = null;
    this.dragMode = 'idle';
    this.dragAnchor = null;
    this.activeStrokePoints = [];
    this.previewHighlight = null;
    this.drawing = false;
  }

  private clearSelection() {
    this.selectedHighlightId = null;
    this.selectedStrokeId = null;
    this.selectedPinId = null;
  }

  private syncAnnotationState() {
    this.hasAnnotations = Boolean(
      this.highlights.length || this.strokes.length || this.pins.length,
    );
    this.canUndo = this.history.length > 0;
    this.host.requestUpdate();
  }

  private getOverlayContext() {
    return this.overlayCanvas?.getContext('2d') ?? null;
  }

  private redrawOverlay() {
    if (!this.overlayCanvas) return;
    const ctx = this.getOverlayContext();
    if (!ctx) return;
    renderOverlay(ctx, {
      highlights: this.highlights,
      previewHighlight: this.previewHighlight,
      strokes: this.strokes,
      activeStrokePoints: this.activeStrokePoints,
      pins: this.pins,
      selectedHighlightId: this.selectedHighlightId,
      selectedStrokeId: this.selectedStrokeId,
      selectedPinId: this.selectedPinId,
      accentColor: this.accentColor,
    });
  }

  private updateOverlayCursor(point?: OverlayPoint) {
    if (!this.overlayCanvas) return;

    if (!point) {
      this.overlayCanvas.style.cursor = this.tool === 'pin' ? 'copy' : 'crosshair';
      return;
    }

    if (this.tool === 'draw') {
      this.overlayCanvas.style.cursor = findStrokeAt(this.strokes, point) ? 'move' : 'crosshair';
      return;
    }

    if (this.tool === 'pin') {
      this.overlayCanvas.style.cursor = findPinAt(this.pins, point) ? 'move' : 'copy';
      return;
    }

    const selectedHighlight = this.selectedHighlight;
    if (selectedHighlight && isPointInRect(point, getResizeHandleBounds(selectedHighlight))) {
      this.overlayCanvas.style.cursor = 'nwse-resize';
      return;
    }

    if (findHighlightAt(this.highlights, point)) {
      this.overlayCanvas.style.cursor = 'move';
      return;
    }

    this.overlayCanvas.style.cursor = 'crosshair';
  }

  setTool(nextTool: AnnotationTool) {
    this.tool = nextTool;
    this.clearSelection();
    this.previewHighlight = null;
    this.redrawOverlay();
    this.updateOverlayCursor();
    this.host.requestUpdate();
  }

  undo = () => {
    const lastEntry = this.history.pop();
    if (!lastEntry) return;

    if (lastEntry.kind === 'highlight') {
      this.highlights = this.highlights.filter((highlight) => highlight.id !== lastEntry.id);
      if (this.selectedHighlightId === lastEntry.id) {
        this.selectedHighlightId = null;
      }
    } else if (lastEntry.kind === 'stroke') {
      this.strokes = this.strokes.filter((stroke) => stroke.id !== lastEntry.id);
      if (this.selectedStrokeId === lastEntry.id) {
        this.selectedStrokeId = null;
      }
    } else {
      this.pins = this.pins.filter((pin) => pin.id !== lastEntry.id);
      if (this.selectedPinId === lastEntry.id) {
        this.selectedPinId = null;
      }
    }

    this.syncAnnotationState();
    this.redrawOverlay();
  };

  clear = () => {
    this.highlights = [];
    this.strokes = [];
    this.pins = [];
    this.history = [];
    this.clearSelection();
    this.previewHighlight = null;
    this.activeStrokePoints = [];
    this.dragMode = 'idle';
    this.syncAnnotationState();
    this.redrawOverlay();
  };

  updatePinNote(index: number, note: string) {
    this.pins = this.pins.map((pin, current) => (current === index ? { ...pin, note } : pin));
    this.host.requestUpdate();
  }

  removePin(index: number) {
    const targetPin = this.pins[index];
    if (!targetPin) return;
    this.pins = this.pins.filter((_, current) => current !== index);
    this.history = this.history.filter(
      (entry) => !(entry.kind === 'pin' && entry.id === targetPin.id),
    );
    if (this.selectedPinId === targetPin.id) {
      this.selectedPinId = null;
    }
    this.syncAnnotationState();
    this.redrawOverlay();
  }

  private onWindowKeyDown = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      this.undo();
      this.updateOverlayCursor();
      return;
    }

    if (event.key === 'h' || event.key === 'H') {
      event.preventDefault();
      this.setTool('highlight');
      return;
    }

    if (event.key === 'd' || event.key === 'D') {
      event.preventDefault();
      this.setTool('draw');
      return;
    }

    if (event.key === 'p' || event.key === 'P') {
      event.preventDefault();
      this.setTool('pin');
      return;
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.host.finishAnnotating();
      return;
    }

    if (event.key !== 'Escape') return;

    if (this.selectedHighlightId) {
      this.highlights = this.highlights.filter(
        (highlight) => highlight.id !== this.selectedHighlightId,
      );
      this.history = this.history.filter(
        (entry) => !(entry.kind === 'highlight' && entry.id === this.selectedHighlightId),
      );
      this.selectedHighlightId = null;
      this.syncAnnotationState();
      this.redrawOverlay();
      this.updateOverlayCursor();
      event.preventDefault();
      return;
    }

    if (this.selectedStrokeId) {
      this.strokes = this.strokes.filter((stroke) => stroke.id !== this.selectedStrokeId);
      this.history = this.history.filter(
        (entry) => !(entry.kind === 'stroke' && entry.id === this.selectedStrokeId),
      );
      this.selectedStrokeId = null;
      this.syncAnnotationState();
      this.redrawOverlay();
      this.updateOverlayCursor();
      event.preventDefault();
      return;
    }

    if (this.selectedPinId) {
      this.pins = this.pins.filter((pin) => pin.id !== this.selectedPinId);
      this.history = this.history.filter(
        (entry) => !(entry.kind === 'pin' && entry.id === this.selectedPinId),
      );
      this.selectedPinId = null;
      this.syncAnnotationState();
      this.redrawOverlay();
      this.updateOverlayCursor();
      event.preventDefault();
      return;
    }

    if (this.previewHighlight) {
      this.previewHighlight = null;
      this.dragMode = 'idle';
      this.drawing = false;
      this.redrawOverlay();
      this.updateOverlayCursor();
      event.preventDefault();
    }
  };

  private createOverlay() {
    this.removeOverlay();
    const canvas = document.createElement('canvas');
    const ratio = window.devicePixelRatio || 1;
    this.overlayRatio = ratio;
    canvas.width = window.innerWidth * ratio;
    canvas.height = window.innerHeight * ratio;
    canvas.style.cssText =
      'position:fixed;inset:0;z-index:10001;width:100vw;height:100vh;cursor:crosshair;touch-action:none;';

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(ratio, ratio);

    canvas.addEventListener('mousedown', this.onOverlayDown);
    canvas.addEventListener('mousemove', this.onOverlayMove);
    canvas.addEventListener('mouseup', this.onOverlayUp);
    canvas.addEventListener('mouseleave', this.onOverlayUp);
    canvas.addEventListener('touchstart', this.onOverlayDown, { passive: false });
    canvas.addEventListener('touchmove', this.onOverlayMove, { passive: false });
    canvas.addEventListener('touchend', this.onOverlayUp);

    document.body.appendChild(canvas);
    this.overlayCanvas = canvas;
    this.redrawOverlay();
    this.updateOverlayCursor();
  }

  private removeOverlay() {
    if (!this.overlayCanvas) return;
    this.overlayCanvas.remove();
    this.overlayCanvas = null;
  }

  private getOverlayPoint(event: MouseEvent | TouchEvent): OverlayPoint {
    const clientX = 'touches' in event ? event.touches[0]?.clientX ?? 0 : event.clientX;
    const clientY = 'touches' in event ? event.touches[0]?.clientY ?? 0 : event.clientY;
    return { x: clientX, y: clientY };
  }

  private onOverlayDown = (event: MouseEvent | TouchEvent) => {
    event.preventDefault();
    const point = this.getOverlayPoint(event);

    if (this.tool === 'pin') {
      const targetPin = findPinAt(this.pins, point);
      if (targetPin) {
        this.clearSelection();
        this.selectedPinId = targetPin.id;
        this.dragMode = 'move-pin';
        this.drawing = true;
        this.redrawOverlay();
        return;
      }

      this.addOverlayPin(point);
      return;
    }

    this.drawing = true;

    if (this.tool === 'draw') {
      const targetStroke = findStrokeAt(this.strokes, point);
      if (targetStroke) {
        this.clearSelection();
        this.selectedStrokeId = targetStroke.id;
        this.dragMode = 'move-stroke';
        this.dragAnchor = point;
        this.redrawOverlay();
        return;
      }

      this.clearSelection();
      this.dragMode = 'draw-stroke';
      this.activeStrokePoints = [point];
      this.redrawOverlay();
      return;
    }

    const selectedHighlight = this.selectedHighlight;
    if (selectedHighlight && isPointInRect(point, getResizeHandleBounds(selectedHighlight))) {
      this.dragMode = 'resize-highlight';
      this.drawing = true;
      return;
    }

    const targetHighlight = findHighlightAt(this.highlights, point);
    if (targetHighlight) {
      this.clearSelection();
      this.selectedHighlightId = targetHighlight.id;
      this.dragMode = 'move-highlight';
      this.dragAnchor = {
        x: point.x - targetHighlight.x,
        y: point.y - targetHighlight.y,
      };
      this.redrawOverlay();
      return;
    }

    this.clearSelection();
    this.dragMode = 'create-highlight';
    this.previewHighlight = {
      id: crypto.randomUUID(),
      x: point.x,
      y: point.y,
      width: 0,
      height: 0,
    };
    this.redrawOverlay();
  };

  private onOverlayMove = (event: MouseEvent | TouchEvent) => {
    if (!this.overlayCanvas) return;
    const point = this.getOverlayPoint(event);
    this.updateOverlayCursor(point);

    if (!this.drawing) return;
    event.preventDefault();

    if (this.dragMode === 'draw-stroke') {
      this.activeStrokePoints = [...this.activeStrokePoints, point];
      this.redrawOverlay();
      return;
    }

    if (this.dragMode === 'move-stroke' && this.selectedStroke && this.dragAnchor) {
      const deltaX = point.x - this.dragAnchor.x;
      const deltaY = point.y - this.dragAnchor.y;
      this.strokes = this.strokes.map((stroke) =>
        stroke.id === this.selectedStrokeId
          ? {
              ...stroke,
              points: stroke.points.map((strokePoint) => ({
                x: Math.max(0, Math.min(window.innerWidth, strokePoint.x + deltaX)),
                y: Math.max(0, Math.min(window.innerHeight, strokePoint.y + deltaY)),
              })),
            }
          : stroke,
      );
      this.dragAnchor = point;
      this.redrawOverlay();
      return;
    }

    if (this.dragMode === 'move-pin' && this.selectedPinId) {
      this.pins = this.pins.map((pin) =>
        pin.id === this.selectedPinId
          ? {
              ...pin,
              x: Math.max(0, Math.min(100, (point.x / window.innerWidth) * 100)),
              y: Math.max(0, Math.min(100, (point.y / window.innerHeight) * 100)),
            }
          : pin,
      );
      this.redrawOverlay();
      return;
    }

    if (this.dragMode === 'create-highlight' && this.previewHighlight) {
      const anchorX = this.previewHighlight.x;
      const anchorY = this.previewHighlight.y;
      this.previewHighlight = {
        ...this.previewHighlight,
        x: Math.min(anchorX, point.x),
        y: Math.min(anchorY, point.y),
        width: Math.abs(point.x - anchorX),
        height: Math.abs(point.y - anchorY),
      };
      this.redrawOverlay();
      return;
    }

    if (this.dragMode === 'move-highlight' && this.selectedHighlight && this.dragAnchor) {
      const nextX = Math.max(
        0,
        Math.min(window.innerWidth - this.selectedHighlight.width, point.x - this.dragAnchor.x),
      );
      const nextY = Math.max(
        0,
        Math.min(window.innerHeight - this.selectedHighlight.height, point.y - this.dragAnchor.y),
      );
      this.highlights = this.highlights.map((highlight) =>
        highlight.id === this.selectedHighlightId ? { ...highlight, x: nextX, y: nextY } : highlight,
      );
      this.redrawOverlay();
      return;
    }

    if (this.dragMode === 'resize-highlight' && this.selectedHighlight) {
      const nextWidth = Math.max(12, point.x - this.selectedHighlight.x);
      const nextHeight = Math.max(12, point.y - this.selectedHighlight.y);
      this.highlights = this.highlights.map((highlight) =>
        highlight.id === this.selectedHighlightId
          ? { ...highlight, width: nextWidth, height: nextHeight }
          : highlight,
      );
      this.redrawOverlay();
    }
  };

  private onOverlayUp = () => {
    this.drawing = false;

    if (this.dragMode === 'draw-stroke' && this.activeStrokePoints.length > 1) {
      const id = crypto.randomUUID();
      this.strokes = [...this.strokes, { id, points: [...this.activeStrokePoints] }];
      this.history.push({ kind: 'stroke', id });
    }

    if (this.dragMode === 'create-highlight' && this.previewHighlight) {
      if (this.previewHighlight.width >= 12 && this.previewHighlight.height >= 12) {
        this.highlights = [...this.highlights, this.previewHighlight];
        this.selectedHighlightId = this.previewHighlight.id;
        this.history.push({ kind: 'highlight', id: this.previewHighlight.id });
      }
      this.previewHighlight = null;
    }

    this.dragMode = 'idle';
    this.dragAnchor = null;
    this.activeStrokePoints = [];
    this.syncAnnotationState();
    this.redrawOverlay();
    this.updateOverlayCursor();
  };

  private addOverlayPin(point: OverlayPoint) {
    const id = crypto.randomUUID();
    this.pins = [
      ...this.pins,
      {
        id,
        x: (point.x / window.innerWidth) * 100,
        y: (point.y / window.innerHeight) * 100,
        note: '',
      },
    ];
    this.clearSelection();
    this.selectedPinId = id;
    this.history.push({ kind: 'pin', id });
    this.syncAnnotationState();
    this.redrawOverlay();
    this.updateOverlayCursor(point);
  }
}
