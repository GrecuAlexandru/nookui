"use client";
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowUpRightIcon } from "@hugeicons/core-free-icons";
import { ChartFrame, type ChartProps } from "../../foundation/chart";
import {
  positive,
  percent,
  shorten,
  sum,
  tileAreas,
  type ChartKey,
} from "../../foundation/chart-geometry";
import { smoothPath } from "../../foundation/smooth";
import { Button } from "../../primitives/button/button";
import s from "../../foundation/chart.module.css";
export type TreemapNode = ChartKey & {
  value?: number;
  children?: readonly TreemapNode[];
};
export type TreemapProps = ChartProps & {
  data: TreemapNode;
  labels?: boolean;
  showValues?: boolean;
  gap?: number;
  focusKey?: string;
  defaultFocusKey?: string;
  onFocusChange?: (key: string) => void;
};
function findPath(node: TreemapNode, id: string): TreemapNode[] | undefined {
  if (node.key === id) return [node];
  for (const child of node.children ?? []) {
    const path = findPath(child, id);
    if (path) return [node, ...path];
  }
}
function weight(node: TreemapNode): number {
  return node.children?.length
    ? sum(node.children.map(weight))
    : positive(node.value ?? 0);
}
export function Treemap({
  data,
  labels = true,
  showValues = false,
  gap = 3,
  focusKey,
  defaultFocusKey,
  onFocusChange,
  legend = false,
  interactive = true,
  ...props
}: TreemapProps) {
  const [local, set] = useState(defaultFocusKey ?? data.key);
  const trail = findPath(data, focusKey ?? local) ?? [data];
  const current = trail.at(-1)!,
    parent = trail.at(-2);
  const nodes = (current.children ?? [])
    .map((node) => ({ ...node, weight: weight(node) }))
    .filter((node) => node.weight);
  const [index, select] = useState<number | null>(
    props.defaultActiveIndex ?? null,
  );
  function focus(key: string) {
    set(key);
    onFocusChange?.(key);
    select(null);
    props.onActiveChange?.(null);
  }
  return (
    <ChartFrame
      {...props}
      interactive={interactive}
      activeIndex={props.activeIndex === undefined ? index : props.activeIndex}
      onActiveChange={(i) => {
        select(i);
        props.onActiveChange?.(i);
      }}
      keys={nodes}
      legend={legend}
      draw={({ visible, width, height, active, highlight, format }) => {
        const items = visible.map((d) => ({
          ...nodes.find((item) => item.key === d.key)!,
          color: d.color,
        }));
        const values = items.map((d) => d.weight),
          total = sum(values);
        const boxes = tileAreas(values, { x: 0, y: 0, width, height });
        const points = items.map((d, i) => {
          const box = boxes.get(i)!;
          return {
            x: box.x + box.width / 2,
            y: box.y + box.height / 2,
            label: d.label,
            values: [
              {
                label: percent(d.weight / total),
                color: d.color,
                value: format(d.weight),
              },
            ],
            activate:
              d.children?.length && interactive
                ? () => focus(d.key)
                : undefined,
          };
        });
        return {
          points,
          empty: !items.length,
          step: (index, key) => {
            // Use the nearest tile across the requested edge. Centers alone
            // can prefer a diagonal tile when one neighbor spans several rows.
            const current = boxes.get(index);
            if (!current) return 0;
            const horizontal = key === "ArrowLeft" || key === "ArrowRight";
            const backwards = key === "ArrowLeft" || key === "ArrowUp";
            const center = horizontal
              ? current.y + current.height / 2
              : current.x + current.width / 2;
            const along = horizontal ? current.x : current.y;
            const edge =
              along +
              (backwards ? 0 : horizontal ? current.width : current.height);
            let best = index,
              distance = Infinity;
            for (const [id, box] of boxes) {
              if (id === index) continue;
              const start = horizontal ? box.x : box.y;
              const end = start + (horizontal ? box.width : box.height);
              const gap = backwards ? edge - end : start - edge;
              if (gap < -0.001) continue;
              const cross = horizontal ? box.y : box.x;
              const offset = Math.max(
                0,
                cross - center,
                center - cross - (horizontal ? box.height : box.width),
              );
              const score = gap * gap + offset * offset;
              if (score < distance) {
                best = id;
                distance = score;
              }
            }
            return best;
          },
          escape: parent ? () => focus(parent.key) : undefined,
          hit: (x, y) => {
            for (const [id, b] of boxes)
              if (
                x >= b.x &&
                x <= b.x + b.width &&
                y >= b.y &&
                y <= b.y + b.height
              )
                return id;
            return null;
          },
          top: (
            <div className={s.row}>
              <div className={s.crumbs}>
                {parent && interactive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(event) => {
                      event.currentTarget
                        .closest("figure")
                        ?.querySelector<HTMLElement>('[role="slider"]')
                        ?.focus({ preventScroll: true });
                      focus(parent.key);
                    }}
                    aria-label={"Back to " + parent.label}
                  >
                    <HugeiconsIcon
                      icon={ArrowLeft01Icon}
                      size={16}
                      aria-hidden
                    />
                    {parent.label}
                  </Button>
                )}
                <span className={s.muted}>{current.label}</span>
              </div>
              <b>{format(total)}</b>
            </div>
          ),
          marks: items.map((item, i) => {
            const box = boxes.get(i)!,
              pad = Math.max(
                0,
                Math.min(gap, box.width * 0.15, box.height * 0.15),
              );
            const w = box.width - pad,
              h = box.height - pad;
            const hot = highlight ? item.key === highlight : active === i;
            const inset = w < 58 ? 4 : 7;
            const drill =
              interactive &&
              !!item.children?.length &&
              (h >= 60 || (w >= 72 && h >= 30));
            const textWidth = w - inset * 2 - (drill && h < 60 ? 16 : 0);
            const title = shorten(item.label, textWidth);
            const value = showValues
              ? format(item.weight)
              : percent(item.weight / total);
            const compact = showValues
              ? value
              : Math.round((item.weight / total) * 100) + "%";
            const detail = [value, compact].find(
              (text) => text.length * 7 <= textWidth,
            );
            return (
              <g className={s.swell} key={item.key}>
                <g
                  transform={
                    "translate(" +
                    (box.x + pad / 2) +
                    " " +
                    (box.y + pad / 2) +
                    ")"
                  }
                >
                  <path
                    d={smoothPath(w, h, Math.min(7, h * 0.2))}
                    fill={item.color}
                    fillOpacity={hot ? 0.34 : 0.16}
                    stroke={item.color}
                    strokeOpacity={hot ? 1 : 0.4}
                    strokeWidth={hot ? 1.5 : 0.75}
                  />
                  {labels && w >= 34 && h >= 22 && (
                    <>
                      <text className={s.ink} x={inset} y={Math.min(h / 2, 16)}>
                        {title}
                      </text>
                      {h > 44 && detail && (
                        <text className={s.ink} x={inset} y={33}>
                          {detail}
                        </text>
                      )}
                      {drill ? (
                        <svg x={w - 20} y={h - 20} width={14} height={14}>
                          <HugeiconsIcon
                            icon={ArrowUpRightIcon}
                            size={14}
                            strokeWidth={1.8}
                            aria-hidden
                          />
                        </svg>
                      ) : null}
                    </>
                  )}
                </g>
              </g>
            );
          }),
        };
      }}
    />
  );
}
