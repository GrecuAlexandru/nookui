export type TransferOption = {
  value: string;
  label: string;
  disabled?: boolean;
};
export function distinct(options: readonly TransferOption[]) {
  const seen = new Set<string>();
  return options.filter((o) => {
    if (seen.has(o.value)) return false;
    seen.add(o.value);
    return true;
  });
}
export function move(
  items: readonly TransferOption[],
  included: ReadonlySet<string>,
  marks: ReadonlySet<string>,
  add: boolean,
) {
  return items
    .filter((o) =>
      marks.has(o.value) && !o.disabled ? add : included.has(o.value),
    )
    .map((o) => o.value);
}
