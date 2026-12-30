import { parseColor, type Color } from "react-aria-components";
export type ColorFormat = "hex" | "rgb" | "hsl" | "oklch";
export function hex(color: Color) {
  return color
    .toString(color.getChannelValue("alpha") < 1 ? "hexa" : "hex")
    .toUpperCase();
}
export function readColor(text: string) {
  try {
    return parseColor(text.trim());
  } catch {
    if (
      typeof document === "undefined" ||
      !/^\s*(?:oklch|hsla?|rgba?)\(/i.test(text) ||
      !CSS.supports("color", text)
    )
      return null;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = text;
    ctx.fillRect(0, 0, 1, 1);
    return parseColor(
      "#" +
        Array.from(ctx.getImageData(0, 0, 1, 1).data, (x) =>
          x.toString(16).padStart(2, "0"),
        ).join(""),
    );
  }
}
export function colorText(color: Color, format: ColorFormat) {
  if (format === "hex") return hex(color);
  const alpha = color.getChannelValue("alpha");
  if (format !== "oklch")
    return color.toString(format === "hsl" ? "hsla" : "rgba");
  const rgb = color.toFormat("rgb");
  const linear = (v: number) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  const r = linear(rgb.getChannelValue("red")),
    g = linear(rgb.getChannelValue("green")),
    b = linear(rgb.getChannelValue("blue"));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const light = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    d = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return (
    "oklch(" +
    (light * 100).toFixed(2) +
    "% " +
    Math.hypot(a, d).toFixed(4) +
    " " +
    (((Math.atan2(d, a) * 180) / Math.PI + 360) % 360).toFixed(1) +
    (alpha === 1 ? "" : " / " + alpha) +
    ")"
  );
}
export function contrast(color: Color, background: Color) {
  const channels = ["red", "green", "blue"] as const;
  const lum = (v: Color) =>
    channels.reduce((total, k, i) => {
      const a = v.getChannelValue("alpha"),
        x =
          (v.toFormat("rgb").getChannelValue(k) * a +
            background.toFormat("rgb").getChannelValue(k) * (1 - a)) /
          255;
      return (
        total +
        [0.2126, 0.7152, 0.0722][i]! *
          (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
  const first = lum(color),
    second = lum(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}
