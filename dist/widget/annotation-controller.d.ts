import type { AnnotationTool, PinAnnotation } from './annotation-types';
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
export declare class AnnotationController {
    private readonly host;
    tool: AnnotationTool;
    pins: PinAnnotation[];
    hasAnnotations: boolean;
    canUndo: boolean;
    selectedPinId: string | null;
    private overlayCanvas;
    private overlayRatio;
    private drawing;
    private highlights;
    private strokes;
    private history;
    private selectedHighlightId;
    private selectedStrokeId;
    private dragMode;
    private dragAnchor;
    private activeStrokePoints;
    private previewHighlight;
    constructor(host: AnnotationHost);
    getOverlayCanvas(): HTMLCanvasElement | null;
    private get accentColor();
    private get selectedHighlight();
    private get selectedStroke();
    /** Create the overlay and start listening for annotation keyboard shortcuts. */
    start(): void;
    /** Tear down the overlay and its keyboard shortcuts. */
    stop(): void;
    reset(): void;
    private clearSelection;
    private syncAnnotationState;
    private getOverlayContext;
    private redrawOverlay;
    private updateOverlayCursor;
    setTool(nextTool: AnnotationTool): void;
    undo: () => void;
    clear: () => void;
    updatePinNote(index: number, note: string): void;
    removePin(index: number): void;
    private onWindowKeyDown;
    private createOverlay;
    private removeOverlay;
    private getOverlayPoint;
    private onOverlayDown;
    private onOverlayMove;
    private onOverlayUp;
    private addOverlayPin;
}
