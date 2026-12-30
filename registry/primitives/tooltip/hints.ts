import type { TooltipProps } from "./tooltip";

export type Tip = Omit<TooltipProps, "children" | "disabled" | "delay">;
export type Hint = { id: string; node: HTMLElement; tip: Tip };
type State = {
  open: boolean;
  hint?: Hint;
  /** Labels that are still sliding out of the shared bubble. */
  past: readonly Hint[];
};
type Member = { node: HTMLElement; tip: Tip; disabled: boolean };

// Crossing a divider shouldn't close the bubble. Reopening soon after it
// closes skips the delay, as Radix does between neighboring tooltips.
const linger = 100;
const warm = 300;

/** Decides which trigger owns the one bubble shared by a TooltipGroup. */
export function createHints(name: string) {
  let state: State = { open: false, past: [] };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let over = "";
  let placed = "";
  let bubble: HTMLElement | null = null;
  let closed = -Infinity;
  const members = new Map<string, Member>();
  const listeners = new Set<() => void>();
  const set = (next: State) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const wait = (run: () => void, ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(run, ms);
  };
  const show = (id: string) => {
    clearTimeout(timer);
    const next = members.get(id);
    const last = state.hint;
    if (!next || next.disabled || (state.open && last?.id === id)) return;
    if (state.open) last?.tip.onOpenChange?.(false);
    set({
      open: true,
      hint: { id, node: next.node, tip: next.tip },
      past:
        bubble && last
          ? [...state.past, last].filter((hint) => hint.id !== id).slice(-4)
          : [],
    });
    next.tip.onOpenChange?.(true);
  };
  const hide = () => {
    clearTimeout(timer);
    if (!state.open) return;
    closed = performance.now();
    set({ ...state, open: false });
    state.hint?.tip.onOpenChange?.(false);
  };
  const near = (x: number, y: number) => {
    if (!state.hint || !bubble) return false;
    const a = state.hint.node.getBoundingClientRect();
    const b = bubble.getBoundingClientRect();
    const slack = 5;
    return (
      x > Math.min(a.left, b.left) - slack &&
      x < Math.max(a.right, b.right) + slack &&
      y > Math.min(a.top, b.top) - slack &&
      y < Math.max(a.bottom, b.bottom) + slack
    );
  };
  return {
    name,
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    join(id: string, member: Member) {
      members.set(id, member);
      if (state.hint?.id !== id) return;
      if (member.disabled) hide();
      else if (state.hint.tip !== member.tip)
        set({ ...state, hint: { id, node: member.node, tip: member.tip } });
    },
    drop(id: string) {
      members.delete(id);
      if (over === id) over = "";
      // The anchor is gone, so there is nowhere left to fade out from.
      if (state.hint?.id === id) {
        clearTimeout(timer);
        set({ open: false, past: [] });
      }
    },
    enter(id: string, delay: number) {
      if (over === id) return;
      over = id;
      if (state.open || performance.now() - closed < warm) show(id);
      else wait(() => show(id), delay);
    },
    leave(id: string, x: number, y: number) {
      if (over === id) over = "";
      if (!state.open) clearTimeout(timer);
      // Radix keeps the bubble reachable from its trigger, but starts watching
      // a moment late. Close here when a fast pointer is already elsewhere.
      else if (placed !== id || !near(x, y)) wait(hide, linger);
    },
    blur(id: string, next: EventTarget | null) {
      if (state.hint?.id !== id) return;
      const inside =
        next instanceof Node &&
        [...members.values()].some(
          (member) => !member.disabled && member.node.contains(next),
        );
      if (!inside) hide();
    },
    show,
    hide,
    hold: () => {
      if (state.open) clearTimeout(timer);
    },
    /** Radix asks to close. Ignore it while another trigger takes over. */
    dismiss() {
      if (state.open && placed === state.hint?.id) wait(hide, linger);
    },
    place(id = "") {
      placed = id;
    },
    mount(node: HTMLElement | null) {
      bubble = node;
    },
    settle() {
      if (state.past.length) set({ ...state, past: [] });
    },
  };
}
export type Hints = ReturnType<typeof createHints>;
