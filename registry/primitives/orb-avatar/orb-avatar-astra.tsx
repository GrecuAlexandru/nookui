import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";
import "../../foundation/tokens.css";
import type { ControlSize } from "../../foundation/field";
import s from "./orb-avatar.module.css";

// Each palette specifies the reflected light, body, shadow and rim of the orb.
export const orbPalettes = {
  pearl: ["#ffe2f0", "#ff86bf", "#7857b4", "#56eaff"],
  iris: ["#8bfcff", "#8264ff", "#3d2582", "#bd85ff"],
  lagoon: ["#f3ffb7", "#6debbb", "#13747b", "#8cf4ff"],
  dusk: ["#ffeab8", "#909cf5", "#334899", "#9fbcff"],
  citrus: ["#fff7b2", "#ffaf55", "#b23a43", "#ff9bb9"],
  glacier: ["#bfffff", "#74cfff", "#3435a9", "#abb7ff"],
  rose: ["#ffe4a8", "#ff8089", "#912761", "#ffa7dd"],
  moss: ["#faf6b6", "#c0ed82", "#22685c", "#9afbec"],
} as const;
export type OrbPalette = keyof typeof orbPalettes;
export type OrbAvatarProps = Omit<ComponentPropsWithRef<"span">, "children"> & {
  /** Omit when a visible name already identifies this avatar. */
  name?: string;
  size?: ControlSize | number;
  palette?: OrbPalette;
  /** Decorative corner mark. Include its meaning in the name if needed. */
  badge?: ReactNode;
};
export function OrbAvatar({
  name,
  size = "md",
  palette = "pearl",
  badge,
  className,
  style,
  ...rest
}: OrbAvatarProps) {
  const [light, body, shadow, rim] = orbPalettes[palette];
  return (
    <span
      role={name ? "img" : undefined}
      aria-label={name}
      aria-hidden={name ? undefined : true}
      {...rest}
      className={[s.root, className].filter(Boolean).join(" ")}
      style={
        {
          "--diameter":
            (typeof size === "number"
              ? size
              : { sm: 24, md: 32, lg: 44 }[size]) + "px",
          "--glint": light,
          "--body": body,
          "--shade": shadow,
          "--rim": rim,
          ...style,
        } as CSSProperties
      }
    >
      <span className={s.glass} />
      {badge && <span className={s.badge}>{badge}</span>}
    </span>
  );
}
