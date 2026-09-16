import { toCanvas } from 'html-to-image';

const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export interface ScreenshotOptions {
  /** The widget host element, excluded from the capture. */
  hostElement: Element;
  /** The annotation overlay canvas, if any — excluded and composited on top. */
  overlayCanvas: HTMLCanvasElement | null;
  hasAnnotations: boolean;
}

/**
 * Capture the current viewport as a JPEG data URL, compositing the annotation
 * overlay on top. Excludes the widget itself and the raw overlay canvas.
 */
export async function captureAnnotatedScreenshot({
  hostElement,
  overlayCanvas,
  hasAnnotations,
}: ScreenshotOptions): Promise<string> {
  // Wait for web fonts so the capture renders in the page's real typefaces
  // rather than a system fallback.
  await document.fonts?.ready;

  let overlayImage: HTMLImageElement | null = null;
  if (overlayCanvas && hasAnnotations) {
    const dataUrl = overlayCanvas.toDataURL('image/png');
    overlayImage = await new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = dataUrl;
    });
  }
  if (overlayCanvas) {
    overlayCanvas.style.display = 'none';
  }

  const viewportCanvas = await toCanvas(document.documentElement, {
    pixelRatio: 1,
    width: window.innerWidth,
    height: window.innerHeight,
    style: {
      transform: `translate(${-window.scrollX}px, ${-window.scrollY}px)`,
      transformOrigin: 'top left',
    },
    filter: (element) => {
      if (!(element instanceof Element)) return true;
      if (element === hostElement || hostElement.contains(element) || element === overlayCanvas) {
        return false;
      }
      // Skip elements that break SVG foreignObject serialization
      const tag = element.tagName;
      if (tag === 'VIDEO' || tag === 'IFRAME' || tag === 'CANVAS' || tag === 'OBJECT') return false;
      return true;
    },
    imagePlaceholder: TRANSPARENT_PIXEL,
    // Embed the page's fonts so the snapshot matches what the user sees.
    skipFonts: false,
  });

  const viewportContext = viewportCanvas.getContext('2d');
  if (!viewportContext) throw new Error('Unable to create viewport canvas');

  if (overlayImage) {
    viewportContext.drawImage(overlayImage, 0, 0, viewportCanvas.width, viewportCanvas.height);
  }

  return viewportCanvas.toDataURL('image/jpeg', 0.82);
}
