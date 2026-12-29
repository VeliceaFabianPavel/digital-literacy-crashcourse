import type { Phone as PhoneState } from '@lumen/sim';
import type { PcStore } from './store.ts';

export function Phone(_: { store: PcStore; phone: PhoneState }) {
  return null;
}
