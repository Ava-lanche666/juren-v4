// Measure on-screen distances so the eraser stays circular on a stretched canvas.
export function eraseStrokes(strokes, from, to, scaleX, scaleY) {
  const radius = 10;
  const steps = Math.max(1, Math.ceil(Math.hypot((to[0] - from[0]) * scaleX, (to[1] - from[1]) * scaleY) / (radius / 2)));
  const samples = Array.from({ length: steps + 1 }, (_, i) => [
    (from[0] + (to[0] - from[0]) * i / steps) * scaleX,
    (from[1] + (to[1] - from[1]) * i / steps) * scaleY,
  ]);
  return strokes.filter(stroke => !stroke.some(([x,y], i) => {
    const [px, py] = stroke[i - 1] || stroke[i];
    const ax = px * scaleX, ay = py * scaleY;
    const dx = (x - px) * scaleX, dy = (y - py) * scaleY;
    const lengthSquared = dx * dx + dy * dy;
    return samples.some(([sx, sy]) => {
      const fraction = lengthSquared ? Math.max(0, Math.min(1, ((sx - ax) * dx + (sy - ay) * dy) / lengthSquared)) : 0;
      return (sx - ax - fraction * dx) ** 2 + (sy - ay - fraction * dy) ** 2 <= radius ** 2;
    });
  }));
}
