import { Button } from '@/components/Button';
import { FieldError } from '@/components/FieldError';
import type { useBudgetFormActions } from './useBudgetFormActions';

interface BudgetFormButtonsProps {
  // "budget-group" o "budget-line": de ahi salen los testID.
  testIDPrefix: string;
  actions: ReturnType<typeof useBudgetFormActions>;
  submitLabel: string;
  onSubmit: () => void;
  deleteLabel: string;
  // Solo al editar algo que ya existe.
  onDelete?: () => void;
}

export const BudgetFormButtons = ({
  testIDPrefix,
  actions: { serverError, isSubmitting, deleting, busy, cancel },
  submitLabel,
  onSubmit,
  deleteLabel,
  onDelete,
}: BudgetFormButtonsProps) => (
  <>
    <FieldError message={serverError} />
    <Button
      testID={`${testIDPrefix}-submit`}
      label={submitLabel}
      loading={isSubmitting}
      disabled={busy}
      onPress={onSubmit}
    />
    <Button testID={`${testIDPrefix}-cancel`} label="Cancelar" variant="secondary" disabled={busy} onPress={cancel} />
    {onDelete && (
      <Button
        testID={`${testIDPrefix}-delete`}
        label={deleteLabel}
        variant="danger"
        loading={deleting}
        disabled={busy}
        onPress={onDelete}
      />
    )}
  </>
);
