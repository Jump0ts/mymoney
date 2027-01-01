import { useCallback } from 'react';

import { openForm } from '@/features/desktop/sidePanel.store';
import { errorMessage } from '@/lib/api';
import { confirmAsync, notify } from '@/utils/alert';
import type { YearMonth } from '@/utils/date';
import { formatMoney } from '@/utils/format';
import type { BudgetEntry } from './budgets.types';
import { canAddExpenseIn, payEntryParams, transferRoute } from './budgets.utils';
import { useToggleEntryPaid } from './useBudgets';

// Tocar una linea que es un traspaso: sin pagar abre la hoja que lo apunta; pagada, lo deshace tras confirmarlo, porque
// cambia los saldos de dos cuentas.
export const useToggleTransfer = (selected: YearMonth, current: YearMonth) => {
  const { mutate } = useToggleEntryPaid(selected);

  return useCallback(
    async (entry: BudgetEntry) => {
      if (entry.transfer) {
        const confirmed = await confirmAsync({
          title: 'Deshacer traspaso',
          message: `"${entry.name}" queda sin pagar y se deshace el traspaso de ${formatMoney(entry.transfer.amount)} (${transferRoute(entry)}).`,
          confirmLabel: 'Deshacer',
        });
        if (!confirmed) return;
        mutate(
          { id: entry.id, paid: false, transfer: true },
          { onError: (error) => notify('No se pudo deshacer', errorMessage(error)) },
        );
        return;
      }
      if (!canAddExpenseIn(selected, current)) {
        notify('Todavía no', 'Los traspasos del presupuesto se apuntan cuando llega el mes.');
      } else if (!entry.fromId || !entry.toId) {
        notify('Falta una cuenta', `Se borró una de las cuentas de "${entry.name}". Pulsa Editar y elige otra.`);
      } else {
        openForm({ pathname: '/pay-entry', params: payEntryParams(entry, selected, current) });
      }
    },
    [mutate, selected, current],
  );
};
