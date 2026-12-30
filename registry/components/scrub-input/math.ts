// Four operations with precedence. Parse numbers only, never evaluate user code.
export function evaluateScrubExpression(
  input: string,
  units: readonly string[] = [],
) {
  let text = input.trim();
  const unit = [...units]
    .sort((a, b) => b.length - a.length)
    .find((u) => u && text.endsWith(u));
  if (unit) text = text.slice(0, -unit.length);
  if (text.length > 160) return null;
  let pos = 0;
  function take(token: string) {
    while (/\s/.test(text[pos] ?? "")) pos++;
    if (text[pos] !== token) return false;
    pos++;
    return true;
  }
  function factor(): number {
    if (take("-")) return -factor();
    if (take("+")) return factor();
    if (take("(")) {
      const n = sum();
      return take(")") ? n : NaN;
    }
    const n = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(text.slice(pos))?.[0];
    if (!n) return NaN;
    pos += n.length;
    return Number(n);
  }
  function product() {
    let n = factor();
    while (true) {
      if (take("*")) n *= factor();
      else if (take("/")) n /= factor();
      else return n;
    }
  }
  function sum() {
    let n = product();
    while (true) {
      if (take("+")) n += product();
      else if (take("-")) n -= product();
      else return n;
    }
  }
  const value = sum();
  return Number.isFinite(value) && pos === text.length ? { value, unit } : null;
}
export function normalizeScrub(
  n: number,
  min: number,
  max: number,
  precision: number,
  wrap: boolean,
) {
  const span = max - min;
  if (wrap && span > 0 && Number.isFinite(span) && (n < min || n > max))
    n = min + ((((n - min) % span) + span) % span);
  return Number(
    Math.max(min, Math.min(max, n)).toFixed(
      Math.max(0, Math.min(12, precision)),
    ),
  );
}
