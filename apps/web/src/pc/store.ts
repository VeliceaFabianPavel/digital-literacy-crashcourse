import { applyPatches, enablePatches, freeze, produceWithPatches, type Patch } from 'immer';
import { createContext, useCallback, useContext, useEffect, useRef, useSyncExternalStore } from 'react';
import { win, type AppId, type Pc, type WinOf } from '@lumen/sim';

enablePatches();

export type KeyHandler = (event: KeyboardEvent) => boolean;

export interface PcStore {
  get: () => Pc;
  update: (change: (pc: Pc) => void) => void;
  set: (pc: Pc) => void;
  patch: (patches: Patch[]) => void;
  subscribe: (listener: () => void) => () => void;
  /** Called with every change, for the replay of what he did. */
  onPatch: ((patches: Patch[]) => void) | null;
  /** Keyboard handlers of open windows, by window id. */
  keys: Map<string, KeyHandler>;
  /** The size of the practice screen and the element that shows it. */
  screen: { w: number; h: number };
  el: HTMLElement | null;
  /** Mouse position on the practice screen. */
  point: (event: { clientX: number; clientY: number }) => { x: number; y: number };
}

export function createPcStore(start: Pc): PcStore {
  let state = freeze(start, true);
  const listeners = new Set<() => void>();
  const tell = () => {
    for (const listener of listeners) listener();
  };
  const store: PcStore = {
    get: () => state,
    update(change) {
      const [next, patches] = produceWithPatches(state, (draft) => {
        change(draft as Pc);
      });
      if (next === state) return;
      state = next as Pc;
      store.onPatch?.(patches);
      tell();
    },
    set(pc) {
      state = freeze(pc, true);
      tell();
    },
    patch(patches) {
      state = applyPatches(state, patches) as Pc;
      tell();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onPatch: null,
    keys: new Map(),
    screen: { w: 1000, h: 688 },
    el: null,
    point({ clientX, clientY }) {
      const box = store.el?.getBoundingClientRect();
      if (!box) return { x: clientX, y: clientY };
      const zoom = box.width / store.screen.w;
      return { x: (clientX - box.left) / zoom, y: (clientY - box.top) / zoom };
    },
  };
  return store;
}

const Context = createContext<PcStore | null>(null);
export const PcProvider = Context.Provider;

export function usePcStore(): PcStore {
  const store = useContext(Context);
  if (!store) throw new Error('This part belongs inside the practice PC.');
  return store;
}

export function usePc<T>(select: (pc: Pc) => T): T {
  const store = usePcStore();
  return useSyncExternalStore(store.subscribe, () => select(store.get()));
}

export const useAct = (): PcStore['update'] => usePcStore().update;

/** Changes the data of one window. */
export function useWinAct<A extends AppId>(id: string, _app: A): (change: (data: WinOf<A>['data'], pc: Pc) => void) => void {
  const { update } = usePcStore();
  return useCallback(
    (change) =>
      update((pc) => {
        const w = win(pc, id);
        if (w) change(w.data as WinOf<A>['data'], pc);
      }),
    [update, id],
  );
}

export function useWinKeys(id: string, handler: KeyHandler): void {
  const { keys } = usePcStore();
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => {
    keys.set(id, (event) => latest.current(event));
    return () => {
      keys.delete(id);
    };
  }, [keys, id]);
}

/** For everything that Windows has and this course does not use. */
export function useNotPart(): (name: string) => () => void {
  const act = useAct();
  return (name) => () =>
    act((pc) => {
      pc.shell.hint = name;
      pc.shell.menu = null;
    });
}
