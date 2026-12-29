/**
 * Finds the thing with this data-t name on the practice PC. The front window wins, menus and dialogs win over windows.
 * The tests send this function into the browser, so it uses nothing from outside.
 */
export function findTarget(name: string, root: ParentNode = document): HTMLElement | null {
  const [t = '', app] = name.split('@');
  const scope = app ? `[data-app="${app}"] ` : '';
  const layer = (el: Element): number => {
    if (el.closest('[data-dialog]')) return 3_000_000;
    if (el.closest('[data-flyout]')) return 2_000_000;
    const window = el.closest<HTMLElement>('[data-win]');
    return window ? 1000 + Number(window.style.zIndex) : 0;
  };
  const shown = [...root.querySelectorAll<HTMLElement>(`${scope}[data-t="${CSS.escape(t)}"]`)].filter((el) => {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0;
  });
  return shown.sort((a, b) => layer(b) - layer(a))[0] ?? null;
}

/** Can he click it, or does another window lie on top of it? */
export function isReachable(el: HTMLElement): boolean {
  const place = el.getBoundingClientRect();
  const points = [[0.5, 0.5], [0.15, 0.5], [0.85, 0.5]] as const;
  return points.some(([x, y]) => {
    const hit = document.elementFromPoint(place.left + place.width * x, place.top + place.height * y);
    // The open box of a spreadsheet lies over its cell and belongs to it.
    const box = hit?.closest<HTMLElement>('[data-for]')?.dataset.for === el.dataset.t;
    return hit !== null && (box || el.contains(hit) || hit.contains(el));
  });
}
