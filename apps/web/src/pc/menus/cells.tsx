import type { MenuEntry } from '../ui.tsx';
import type { PcStore } from '../store.ts';

export const cellMenu = (_store: PcStore, _win: string, _notPart: (name: string) => () => void): { entries: MenuEntry[] } => ({ entries: [] });
