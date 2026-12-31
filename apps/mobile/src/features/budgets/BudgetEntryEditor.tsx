import { LINE_TYPE_OPTIONS, LINE_TYPE_OPTIONS_NO_ENVELOPE, SCOPE_OPTIONS_EDIT } from './budgets.constants';
import type { BudgetEntry } from './budgets.types';
import { formatAmountForInput, getLineType, toLinePayload, transferRoute } from './budgets.utils';
import { BudgetLineForm } from './BudgetLineForm';
import { useDeleteEntry, useUpdateEntry } from './useBudgets';

interface BudgetEntryEditorProps {
  entry: BudgetEntry;
  onDone: () => void;
}

export const BudgetEntryEditor = ({ entry, onDone }: BudgetEntryEditorProps) => {
  const { mutateAsync: updateEntry } = useUpdateEntry();
  const { mutateAsync: deleteEntry } = useDeleteEntry();

  return (
    <BudgetLineForm
      defaultValues={{
        name: entry.name,
        // Con el traspaso ya apuntado no se eligen ni el tipo ni las cuentas, y puede faltar una que se borro.
        lineType: entry.transfer ? 'EXPENSE' : getLineType(entry),
        amount: formatAmountForInput(entry.amount),
        scope: 'month',
        fromId: entry.fromId ?? '',
        toId: entry.toId ?? '',
      }}
      paidTransfer={entry.transfer ? transferRoute(entry) : undefined}
      lineTypeOptions={entry.fromTransaction ? LINE_TYPE_OPTIONS_NO_ENVELOPE : LINE_TYPE_OPTIONS}
      scopeOptions={entry.itemId ? SCOPE_OPTIONS_EDIT : null}
      submitLabel="Guardar"
      onSubmit={async (values) => {
        await updateEntry({ entry, line: toLinePayload(values), scope: values.scope });
        onDone();
      }}
      onDelete={async (scope) => {
        await deleteEntry({ entry, scope });
        onDone();
      }}
      onCancel={onDone}
    />
  );
};
