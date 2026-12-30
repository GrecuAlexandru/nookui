export type Point = { x: number; y: number; p: number };
export type Stroke = { points: readonly Point[]; width: number; color: string };
const xy = (x: number, y: number) => x.toFixed(2) + " " + y.toFixed(2);
// Smooth the center line and offset it along its normals for pressure-dependent ink.
export function signaturePath({ points, width }: Stroke) {
  if (!points.length) return "";
  const first = points[0]!,
    radius = width / 2;
  if (points.length === 1)
    return (
      "M" +
      xy(first.x - radius, first.y) +
      "a" +
      radius +
      " " +
      radius +
      " 0 1 0 " +
      width +
      " 0a" +
      radius +
      " " +
      radius +
      " 0 1 0 " +
      -width +
      " 0"
    );
  const a: string[] = [],
    b: string[] = [];
  const path = points.map((p, i) => {
    const prev = points[i - 1],
      next = points[i + 1];
    return prev && next
      ? {
          x: (prev.x + 2 * p.x + next.x) / 4,
          y: (prev.y + 2 * p.y + next.y) / 4,
          p: p.p,
        }
      : p;
  });
  path.forEach((p, i) => {
    const prev = path[i - 1] ?? p,
      next = path[i + 1] ?? p,
      dx = next.x - prev.x,
      dy = next.y - prev.y;
    const taper = 0.42 + 0.58 * Math.min(1, i / 4, (points.length - i) / 5),
      r = (radius * (0.5 + p.p) * taper) / (Math.hypot(dx, dy) || 1);
    a.push(xy(p.x - dy * r, p.y + dx * r));
    b.push(xy(p.x + dy * r, p.y - dx * r));
  });
  return "M" + a.concat(b.reverse()).join("L") + "Z";
}
export function signatureToSvg(strokes: readonly Stroke[]) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="228" viewBox="0 0 600 228">' +
    strokes
      .map(
        (line) =>
          '<path fill="' +
          (/^#[0-9a-f]{3,8}$/i.test(line.color) ? line.color : "#222") +
          '" d="' +
          signaturePath(line) +
          '"/>',
      )
      .join("") +
    "</svg>"
  );
}
export async function signatureToPng(strokes: readonly Stroke[], scale = 2) {
  const canvas = document.createElement("canvas");
  canvas.width = 600 * scale;
  canvas.height = 228 * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  for (const line of strokes) {
    ctx.fillStyle = line.color;
    ctx.fill(new Path2D(signaturePath(line)));
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) =>
      blob ? resolve(blob) : reject(new Error("Cannot encode signature.")),
    ),
  );
}
