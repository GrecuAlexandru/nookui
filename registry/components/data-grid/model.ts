export type GridSort = {
  column: string;
  direction: "ascending" | "descending";
};
export function orderedRows<T>(
  rows: readonly T[],
  sort: GridSort | null,
  columns: readonly { id: string; compare?: (a: T, b: T) => number }[],
) {
  const compare = columns.find((c) => c.id === sort?.column)?.compare;
  return compare
    ? [...rows].sort((a, b) =>
        sort?.direction === "descending" ? compare(b, a) : compare(a, b),
      )
    : rows;
}
export function columnWidth(
  column: { width?: number; minWidth?: number; maxWidth?: number },
  requested?: number,
) {
  return Math.max(
    column.minWidth ?? 84,
    Math.min(column.maxWidth ?? 640, requested ?? column.width ?? 132),
  );
}
