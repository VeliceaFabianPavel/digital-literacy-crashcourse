import type { Menu } from '@lumen/sim';
import type { MenuEntry } from '../ui.tsx';
import type { PcStore } from '../store.ts';

export const textMenu = (_store: PcStore, _menu: Extract<Menu, { kind: 'text' }>, _notPart: (name: string) => () => void): { entries: MenuEntry[] } => ({ entries: [] });
