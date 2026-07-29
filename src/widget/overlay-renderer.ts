import type {
  HighlightAnnotation,
  OverlayPoint,
  PinAnnotation,
  StrokeAnnotation,
} from './annotation-types';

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

export function drawHighlight(
  ctx: CanvasRenderingContext2D,
  highlight: HighlightAnnotation,
  selected: boolean,
  accentColor: string,
) {
  ctx.fillStyle = `${accentColor}33`;
  ctx.fillRect(highlight.x, highlight.y, highlight.width, highlight.height);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = selected ? 3 : 2;
  ctx.setLineDash([8, 4]);
  ctx.strokeRect(highlight.x, highlight.y, highlight.width, highlight.height);
  ctx.setLineDash([]);

  if (!selected) return;

  const handleSize = 10;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(
    highlight.x + highlight.width - handleSize / 2,
    highlight.y + highlight.height - handleSize / 2,
    handleSize,
    handleSize,
  );
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(
    highlight.x + highlight.width - handleSize / 2,
    highlight.y + highlight.height - handleSize / 2,
    handleSize,
    handleSize,
  );
}

export function drawStroke(
  ctx: CanvasRenderingContext2D,
  points: OverlayPoint[],
  selected: boolean,
  accentColor: string,
) {
  if (points.length < 2) return;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = selected ? 6 : 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) {
    ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
}

export function drawPins(
  ctx: CanvasRenderingContext2D,
  pins: PinAnnotation[],
  selectedPinId: string | null,
  accentColor: string,
) {
  pins.forEach((pin, index) => {
    const x = (pin.x / 100) * window.innerWidth;
    const y = (pin.y / 100) * window.innerHeight;
    const selected = pin.id === selectedPinId;
    if (selected) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), x, y);
  });
}

export function renderOverlay(ctx: CanvasRenderingContext2D, scene: OverlayScene) {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  for (const highlight of scene.highlights) {
    drawHighlight(ctx, highlight, highlight.id === scene.selectedHighlightId, scene.accentColor);
  }

  if (scene.previewHighlight) {
    drawHighlight(ctx, scene.previewHighlight, false, scene.accentColor);
  }

  for (const stroke of scene.strokes) {
    drawStroke(ctx, stroke.points, stroke.id === scene.selectedStrokeId, scene.accentColor);
  }

  if (scene.activeStrokePoints.length > 1) {
    drawStroke(ctx, scene.activeStrokePoints, false, scene.accentColor);
  }

  drawPins(ctx, scene.pins, scene.selectedPinId, scene.accentColor);
}
