export type FieldChange = {
  id: string;
  label: string;
  before: string;
  after: string;
};
export function differences(items: readonly FieldChange[]) {
  const seen = new Set<string>();
  return items.filter(({ id, before, after }) => {
    if (!id || before === after || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
export function ordered(ids: readonly string[], selection: readonly string[]) {
  const wanted = new Set(selection);
  return ids.filter((id) => wanted.has(id));
}
