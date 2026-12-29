import { yupResolver } from '@hookform/resolvers/yup';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Button } from '@/components/Button';
import { CalendarGrid } from '@/components/CalendarGrid';
import { Field } from '@/components/Field';
import { FieldError } from '@/components/FieldError';
import { FormInput } from '@/components/FormInput';
import { FormSheet } from '@/components/FormSheet';
import { Input } from '@/components/Input';
import { MonthYearPicker } from '@/components/MonthYearPicker';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { toOptions } from '@/features/accounts/accounts.utils';
import { useAccounts } from '@/features/accounts/useAccounts';
import { CategoryChips } from '@/features/categories/CategoryChips';
import { categoriesOfType } from '@/features/categories/categories.utils';
import { useCategories } from '@/features/categories/useCategories';
import { useReminderSettings } from '@/features/reminders/useReminders';
import { useTheme } from '@/hooks/use-theme';
import { parseMonthKey } from '@/utils/date';
import { formatDate } from '@/utils/format';
import { FREQUENCY_OPTIONS, POST_OPTIONS, REMIND_OPTIONS, TYPE_OPTIONS } from './recurring.constants';
import { recurringSchema, type RecurringFormValues } from './recurring.schema';
import type { Recurring, RecurringInput } from './recurring.types';
import { toRecurringFormValues, toRecurringInput } from './recurring.utils';
import { RecurringLinePicker } from './RecurringLinePicker';
import { styles } from './RecurringForm.styles';

// Hasta donde se puede poner el proximo cargo: uno anual que se acaba de pagar es dentro de un ano.
const MAX_MONTHS_AHEAD = 12;

interface RecurringFormProps {
  // El que se edita; sin el, uno nuevo.
  item?: Recurring;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (input: RecurringInput) => void;
  onDelete?: () => void;
}

export const RecurringForm = ({ item, isSubmitting, submitError, onSubmit, onDelete }: RecurringFormProps) => {
  const theme = useTheme();
  const { data: categories } = useCategories();
  const [showCalendar, setShowCalendar] = useState(false);
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RecurringFormValues>({
    resolver: yupResolver(recurringSchema),
    defaultValues: toRecurringFormValues(item),
  });
  const frequency = useWatch({ control, name: 'frequency' });
  const type = useWatch({ control, name: 'type' });
  const remindDaysBefore = useWatch({ control, name: 'remindDaysBefore' });
  const { data: reminders } = useReminderSettings();
  const accounts = useAccounts().data?.accounts ?? [];
  const roots = accounts.filter(({ parentId }) => !parentId);
  const pots = accounts.filter(({ parentId }) => parentId);
  const accountId = useWatch({ control, name: 'accountId' });
  // Lo que va a una tarjeta sale de la cuenta con el recibo: no hay que sacarlo de un apartado.
  const onCard = roots.some(({ id, card }) => id === accountId && card);
  const income = type === 'INCOME';
  const dateLabel = income ? 'Próximo ingreso' : 'Próximo cargo';
  const [viewed, setViewed] = useState(() => parseMonthKey(toRecurringFormValues(item).nextDate));

  return (
    <FormSheet contentContainerStyle={styles.content}>
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <SegmentedControl
            accessibilityLabel="Tipo de recurrente"
            options={TYPE_OPTIONS}
            value={field.value}
            onChange={(next) => {
              if (next === field.value) return;
              field.onChange(next);
              // Cada tipo tiene sus categorias, y un ingreso ni paga una linea del presupuesto ni pide preparar dinero.
              setValue('categoryId', '');
              setValue('budgetItemId', null);
              setValue('potId', null);
              setValue('remindDaysBefore', null);
            }}
          />
        )}
      />

      <Field label="Nombre">
        <FormInput
          control={control}
          name="name"
          accessibilityLabel="Nombre"
          placeholder={income ? 'Nómina, alquiler…' : 'Netflix, gimnasio, seguro…'}
        />
      </Field>

      <Field label={income ? 'Importe de cada ingreso' : 'Importe de cada cargo'}>
        <FormInput
          control={control}
          name="amount"
          accessibilityLabel="Importe en euros"
          placeholder="0,00 €"
          keyboardType="decimal-pad"
        />
      </Field>

      <Field label="Cada cuánto">
        <Controller
          control={control}
          name="frequency"
          render={({ field }) => (
            <SegmentedControl
              accessibilityLabel="Cada cuánto"
              options={FREQUENCY_OPTIONS}
              value={field.value}
              onChange={(next) => {
                field.onChange(next);
                // A uno semanal solo le vale una linea variable: la elegida puede no serlo.
                if (next === 'WEEKLY' && next !== field.value) setValue('budgetItemId', null);
              }}
            />
          )}
        />
      </Field>

      <Controller
        control={control}
        name="nextDate"
        render={({ field }) => (
          <Field label={dateLabel}>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={`${dateLabel}: ${formatDate(`${field.value}T12:00:00`)}`}
              accessibilityState={{ expanded: showCalendar }}
              testID="recurring-date-toggle"
              onPress={() => setShowCalendar(!showCalendar)}>
              <Input
                editable={false}
                value={formatDate(`${field.value}T12:00:00`)}
                style={styles.dateInput}
                importantForAccessibility="no"
                accessibilityElementsHidden
              />
            </AnimatedPressable>
            {showCalendar && (
              <>
                <MonthYearPicker
                  year={viewed.year}
                  month={viewed.month}
                  maxMonthsAhead={MAX_MONTHS_AHEAD}
                  onChange={(year, month) => setViewed({ year, month })}
                />
                <CalendarGrid
                  year={viewed.year}
                  month={viewed.month}
                  selectedDate={field.value}
                  minDate={new Date()}
                  onSelectDate={(dateKey) => {
                    field.onChange(dateKey);
                    setShowCalendar(false);
                  }}
                />
              </>
            )}
          </Field>
        )}
      />

      <Field label="Categoría">
        <Controller
          control={control}
          name="categoryId"
          render={({ field }) => (
            <CategoryChips
              categories={categoriesOfType(categories, type)}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <FieldError message={errors.categoryId?.message} />
      </Field>

      {!income && (
        <Controller
          control={control}
          name="budgetItemId"
          render={({ field }) => (
            <RecurringLinePicker value={field.value} frequency={frequency} onChange={field.onChange} />
          )}
        />
      )}

      {/* Con una sola cuenta no hay nada que elegir. */}
      {roots.length > 1 && (
        <Field label={income ? 'Cuenta en la que entra' : 'Cuenta en la que se cobra'}>
          <Controller
            control={control}
            name="accountId"
            render={({ field }) => (
              <CategoryChips
                accessibilityLabel="Cuenta"
                categories={roots}
                value={field.value ?? roots.find(({ isMain }) => isMain)?.id ?? ''}
                onChange={(id) => {
                  field.onChange(id);
                  if (roots.some((root) => root.id === id && root.card)) setValue('potId', null);
                }}
              />
            )}
          />
        </Field>
      )}

      {!income && !onCard && pots.length > 0 && (
        <Field label="Apartado del que sale el dinero">
          <Controller
            control={control}
            name="potId"
            render={({ field }) => (
              <CategoryChips
                accessibilityLabel="Apartado del que sale el dinero"
                categories={[...toOptions(accounts, pots), { id: '', name: 'Ninguno', color: theme.textSecondary }]}
                value={field.value ?? ''}
                onChange={(id) => field.onChange(id || null)}
              />
            )}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Antes del cobro, Resumen te recordará pasarlo a la cuenta.
          </ThemedText>
        </Field>
      )}

      <Controller
        control={control}
        name="autoPost"
        render={({ field }) => (
          <Field label="Al llegar el día">
            <SegmentedControl
              accessibilityLabel="Al llegar el día"
              options={POST_OPTIONS}
              value={field.value ? 'auto' : 'manual'}
              onChange={(option) => field.onChange(option === 'auto')}
            />
            <ThemedText type="small" themeColor="textSecondary">
              {field.value
                ? `El ${income ? 'ingreso' : 'gasto'} aparece en Movimientos sin que hagas nada.`
                : `Te preguntamos en Resumen si ${income ? 'ha llegado' : 'se ha cobrado'}, y lo apuntas con un toque.`}
            </ThemedText>
          </Field>
        )}
      />

      {!income && (
        <Controller
          control={control}
          name="remindDaysBefore"
          render={({ field }) => (
            <Field label="Avisarme antes del cobro">
              <SegmentedControl
                accessibilityLabel="Avisarme antes del cobro"
                options={REMIND_OPTIONS}
                value={field.value === null ? 'no' : String(field.value)}
                onChange={(option) => field.onChange(option === 'no' ? null : Number(option))}
              />
              {field.value !== null && reminders?.devices === 0 && (
                <ThemedText type="small" themeColor="textSecondary">
                  Aún no te llegarán: activa antes los avisos en Ajustes, desde el móvil donde los quieras.
                </ThemedText>
              )}
            </Field>
          )}
        />
      )}
      {remindDaysBefore !== null && (
        <Field label="Qué recordarme (opcional)">
          <FormInput
            control={control}
            name="reminderNote"
            accessibilityLabel="Qué recordarme"
            placeholder="Sacar el dinero del apartado"
          />
        </Field>
      )}

      <FieldError message={submitError} />
      <Button
        label={item ? 'Guardar cambios' : 'Añadir recurrente'}
        loading={isSubmitting}
        onPress={handleSubmit((values) => onSubmit(toRecurringInput(values)))}
      />
      {onDelete && (
        <Button label="Borrar recurrente" variant="secondary" disabled={isSubmitting} onPress={onDelete} />
      )}
    </FormSheet>
  );
};
