import type { Dialog } from '@lumen/sim';
export const ChartDialog = (_: { d: Extract<Dialog, { kind: 'chart' }> }) => null;
export const SortDialog = (_: { d: Extract<Dialog, { kind: 'sort' }> }) => null;
export const TableDialog = (_: { d: Extract<Dialog, { kind: 'table' }> }) => null;
