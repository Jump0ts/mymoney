import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import type { RecurringInput } from './recurring.types';
import { RecurringForm } from './RecurringForm';
import { withoutSameDate } from './recurring.utils';
import { useDeleteRecurring, useRecurring, useSaveRecurring } from './useRecurring';
import { styles } from '@/screens/recurring.styles';
import { ApiError } from '@/lib/api';
import { confirmHaptic } from '@/lib/haptics';
import { confirmAsync } from '@/utils/alert';

// Con `id` edita ese recurrente; sin el, crea uno.
export const EditRecurring = ({ id, onDone }: { id?: string; onDone: () => void }) => {
  const { data: items, isLoading } = useRecurring();
  const save = useSaveRecurring();
  const remove = useDeleteRecurring();
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Lo editado se busca una sola vez: al borrarlo, la lista se refresca y ya no estaria antes de cerrar la hoja.
  const [item, setItem] = useState(items?.find((candidate) => candidate.id === id));
  const found = items?.find((candidate) => candidate.id === id);
  if (id && !item && found) setItem(found);

  if (id && !item) {
    return (
      <ThemedView style={styles.container}>
        {!isLoading && <ThemedText style={styles.content}>No encontramos ese gasto recurrente.</ThemedText>}
      </ThemedView>
    );
  }

  const onError = (err: Error) => setSubmitError(err instanceof ApiError ? err.message : 'Error inesperado');

  const handleSubmit = (input: RecurringInput) => {
    setSubmitError(null);
    save.mutate(
      { id, ...withoutSameDate(input, item) },
      {
        onSuccess: () => {
          confirmHaptic();
          onDone();
        },
        onError,
      },
    );
  };

  const handleDelete = async (itemId: string, name: string) => {
    const confirmed = await confirmAsync({
      title: 'Borrar recurrente',
      message: `"${name}" dejará de apuntarse. Los movimientos que ya tienes se quedan.`,
      confirmLabel: 'Borrar',
      destructive: true,
    });
    if (confirmed) remove.mutate(itemId, { onSuccess: onDone, onError });
  };

  return (
    <RecurringForm
      item={item}
      isSubmitting={save.isPending || remove.isPending}
      submitError={submitError}
      onSubmit={handleSubmit}
      onDelete={item && (() => void handleDelete(item.id, item.name))}
    />
  );
};
