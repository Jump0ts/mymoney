import type { PayEntryParams } from './budgets.utils';
import { PayEntryForm } from './PayEntryForm';
import { PayTransfer } from './PayTransfer';
import { usePayEntry } from './usePayEntry';

interface PayEntryProps {
  params: PayEntryParams;
  onDone: () => void;
}

// Hoja de "marcar como pagada" de Presupuesto: crea el gasto real de la linea (ya enlazado) con su categoria. En un
// sobre apunta un gasto mas, sin proponer importe. En un reembolso crea lo que te devuelven (un gasto de importe
// negativo). Al confirmar vibra una vez y se cierra (ver usePayEntry).
const PayExpense = ({ params, onDone }: PayEntryProps) => {
  const { handleSubmit, isSubmitting, submitError } = usePayEntry(params, onDone);

  return (
    <PayEntryForm
      entryName={params.name}
      plannedAmount={params.amount}
      spentAmount={params.envelope ? (params.spent ?? '0') : undefined}
      refund={Boolean(params.refund)}
      defaultCategoryId={params.categoryId}
      isSubmitting={isSubmitting}
      submitError={submitError}
      onSubmit={handleSubmit}
    />
  );
};

// Un traspaso entre cuentas se apunta como tal; todo lo demas es un gasto.
export const PayEntry = (props: PayEntryProps) => (props.params.transfer ? <PayTransfer {...props} /> : <PayExpense {...props} />);
