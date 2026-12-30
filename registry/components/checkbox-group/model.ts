export function groupSelection(
  selected: readonly string[],
  enabled: readonly string[],
  limit = Infinity,
) {
  const values = new Set(selected);
  const active = enabled.filter((id) => values.has(id));
  const all = active.length === enabled.length && !!enabled.length;
  const next = all
    ? selected.filter((id) => !enabled.includes(id))
    : [...new Set([...selected, ...enabled])];
  return {
    all,
    mixed: !!active.length && !all,
    next,
    blocked: !enabled.length || (!all && next.length > limit),
  };
}
