import { useState } from 'react';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FieldError } from '@/components/FieldError';
import { FormSheet } from '@/components/FormSheet';
import { Skeleton } from '@/components/Skeleton';
import { ThemedText } from '@/components/themed-text';
import { styles } from '@/features/accounts/AccountForm.styles';
import { errorMessage } from '@/lib/api';
import { confirmHaptic } from '@/lib/haptics';
import { confirmAsync } from '@/utils/alert';
import { addMonths, type YearMonth } from '@/utils/date';
import { formatMonthName } from '@/utils/format';
import type { MonthStart } from './months.types';
import { dayLabel, findStart, periodOf, previewText, startBounds } from './months.utils';
import { PeriodCalendar } from './PeriodCalendar';
import { useMonths, useSaveStart, useStartPreview } from './useMonths';

interface MonthStartFormProps {
  // Llegan por la ruta.
  year?: string;
  month?: string;
  onDone: () => void;
}

interface FieldsProps {
  target: YearMonth;
  starts: MonthStart[];
  today: string;
  onDone: () => void;
}

const MonthStartFields = ({ target, starts, today, onDone }: FieldsProps) => {
  const name = formatMonthName(target.year, target.month);
  const bounds = startBounds(target, today);
  const start = periodOf(target, starts).from;
  // Hoy, salvo que el mes ya haya empezado: entonces se parte de como esta.
  const [startsOn, setStartsOn] = useState(start < today ? start : today);
  const preview = useStartPreview(target, startsOn);
  const save = useSaveStart(target);

  // Adelantar el inicio trae movimientos a este mes; atrasarlo los devuelve al anterior.
  const movesTo = startsOn < start ? target : addMonths(target, -1);

  const submit = (day: string | null) =>
    save.mutate(day, {
      onSuccess: () => {
        confirmHaptic();
        onDone();
      },
    });

  const reset = async () => {
    const confirmed = await confirmAsync({
      title: `Empezar ${name} el día 1`,
      message: 'Los movimientos anteriores al día 1 volverán al mes de su fecha.',
      confirmLabel: 'Empezar el día 1',
    });
    if (confirmed) submit(null);
  };

  return (
    <>
      <ThemedText type="small" themeColor="textSecondary">
        Elige el día en que cobraste. Desde ese día, todo cuenta para {name}. Cada movimiento conserva su fecha.
      </ThemedText>

      <PeriodCalendar period={bounds} selectedDate={startsOn} onSelectDate={setStartsOn} />

      <Card>
        <ThemedText type="small" accessibilityLiveRegion="polite">
          {preview.data
            ? previewText(preview.data, movesTo)
            : preview.isError
              ? 'No se ha podido comprobar qué movimientos cambian de mes.'
              : 'Comprobando qué movimientos cambian de mes…'}
        </ThemedText>
      </Card>

      <FieldError message={save.isError ? errorMessage(save.error) : undefined} />
      <Button
        label={`Empezar ${name} el ${dayLabel(startsOn)}`}
        loading={save.isPending}
        disabled={startsOn === start || preview.isPlaceholderData || !preview.data}
        onPress={() => submit(startsOn)}
      />
      {findStart(target, starts) && <Button label="Volver a empezar el día 1" variant="secondary" disabled={save.isPending} onPress={() => void reset()} />}
    </>
  );
};

// Que dia empieza un mes.
export const MonthStartForm = ({ year, month, onDone }: MonthStartFormProps) => {
  const { starts, today, isLoading } = useMonths();
  const target = { year: Number(year), month: Number(month) };
  // La direccion se puede escribir a mano: un mes que no existe o que aun no puede empezar.
  const isValid = target.month >= 1 && target.month <= 12 && target.year >= 2000 && startBounds(target, today).from <= today;

  return (
    <FormSheet contentContainerStyle={styles.content}>
      {isLoading ? (
        <Skeleton height={320} width="100%" />
      ) : isValid ? (
        <MonthStartFields target={target} starts={starts} today={today} onDone={onDone} />
      ) : (
        <ThemedText accessibilityRole="alert">Ese mes todavía no puede empezar.</ThemedText>
      )}
    </FormSheet>
  );
};
