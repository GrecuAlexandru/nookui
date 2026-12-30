// Smooth uses an 11px corner with handles 72% of its length. Straight edges
// absorb changes in width so short labels and icon buttons keep the same curve.
export function smoothPath(
  width: number,
  height: number,
  radius: number | "scaled" = 11,
) {
  // Compact faces use the same proportion as the 38px medium button.
  // The path follows the center of the 1px stroke.
  const short = Math.min(width, height);
  const corner = radius === "scaled" ? (short + 1) * (11 / 38) : radius;
  const r = Math.min(corner, short / 2);
  const k = r * 0.72;
  const half = (sign: number) => {
    const x = (n: number) => sign * n;
    return [
      `h${x(width - 2 * r)}`,
      `c${x(k)} 0 ${x(r)} ${x(r - k)} ${x(r)} ${x(r)}`,
      `v${x(height - 2 * r)}`,
      `c0 ${x(k)} ${x(k - r)} ${x(r)} ${x(-r)} ${x(r)}`,
    ].join(" ");
  };
  return `M${r} 0 ${half(1)} ${half(-1)} Z`;
}
