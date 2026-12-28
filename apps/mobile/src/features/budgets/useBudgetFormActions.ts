import { useState } from 'react';

import { errorMessage } from '@/lib/api';
import { confirmAsync } from '@/utils/alert';
import { confirmDiscard, useReportDirty } from './useEditGuard';

interface BudgetFormActionsOptions {
  isDirty: boolean;
  isSubmitting: boolean;
  // Pregunta al cancelar con cambios sin guardar.
  discardMessage: string;
  onCancel: () => void;
}

// Lo comun a los formularios de grupo y de linea: guardar, borrar con confirmacion y cancelar sin perder cambios.
export const useBudgetFormActions = ({ isDirty, isSubmitting, discardMessage, onCancel }: BudgetFormActionsOptions) => {
  const [serverError, setServerError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  useReportDirty(isDirty);

  // true si ha ido bien; si no, deja el mensaje a la vista.
  const attempt = async (action: () => Promise<unknown>): Promise<boolean> => {
    setServerError(null);
    try {
      await action();
      return true;
    } catch (error) {
      setServerError(errorMessage(error));
      return false;
    }
  };

  const cancel = async () => {
    if (isDirty && !(await confirmDiscard(discardMessage))) return;
    onCancel();
  };

  const remove = async (title: string, message: string, action: () => Promise<unknown>) => {
    if (!(await confirmAsync({ title, message, confirmLabel: 'Borrar', destructive: true }))) return;
    setDeleting(true);
    if (!(await attempt(action))) setDeleting(false);
  };

  // Con una peticion en curso (`busy`) no se puede cancelar, borrar ni volver a enviar.
  return { serverError, isSubmitting, deleting, busy: isSubmitting || deleting, attempt, cancel, remove };
};
