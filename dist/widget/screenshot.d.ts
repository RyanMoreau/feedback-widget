export interface ScreenshotOptions {
    /** The widget host element, excluded from the capture. */
    hostElement: Element;
    /** The annotation overlay canvas, if any — excluded and composited on top. */
    overlayCanvas: HTMLCanvasElement | null;
    hasAnnotations: boolean;
    /**
     * Embed the page's fonts so the capture matches the real typography. Off by
     * default — embedding fetches font files, which can be slow or CORS-blocked
     * on arbitrary sites. Enable it on sites you control (e.g. same-origin or
     * CORS-open fonts).
     */
    captureFonts?: boolean;
    /** Capture resolution multiplier. Default 1. Higher = crisper but larger. */
    pixelRatio?: number;
}
/**
 * Capture the current viewport as a JPEG data URL, compositing the annotation
 * overlay on top. Excludes the widget itself and the raw overlay canvas.
 */
export declare function captureAnnotatedScreenshot({ hostElement, overlayCanvas, hasAnnotations, captureFonts, pixelRatio, }: ScreenshotOptions): Promise<string>;
