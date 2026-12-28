import { openForm } from '@/features/desktop/sidePanel.store';
import type { Transaction } from './transactions.types';

// Solo el id va en la URL. En web, Expo Router serializa los params en la query string; meter el movimiento entero
// (importe, descripcion...) ahi lo dejaria en el historial del navegador y en logs de acceso.
export const openEditTransaction = ({ id }: Transaction) =>
  openForm({ pathname: '/edit-transaction/[id]', params: { id } });
