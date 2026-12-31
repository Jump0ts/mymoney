import type { PayEntryParams } from '@/features/budgets/budgets.utils';

// Los formularios que en el movil son una pantalla propia y en escritorio se abren en el panel lateral. Con la misma
// forma que una ruta de Expo Router, para poder abrirlos de las dos maneras.
export type FormTarget =
  | { pathname: '/add-transaction'; params?: { groupId?: string; date?: string } }
  | { pathname: '/edit-transaction/[id]'; params: { id: string } }
  | { pathname: '/recurring-form'; params?: { id?: string } }
  | { pathname: '/account-form'; params?: { id?: string; parentId?: string; card?: string } }
  | { pathname: '/transfer-form'; params?: { fromId?: string; toId?: string } }
  | { pathname: '/month-start'; params: { year: string; month: string } }
  | { pathname: '/pay-entry'; params: PayEntryParams };
