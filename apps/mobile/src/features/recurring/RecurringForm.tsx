import { yupResolver } from '@hookform/resolvers/yup';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Button } from '@/components/Button';
import { CalendarGrid } from '@/components/CalendarGrid';
import { FieldError } from '@/components/FieldError';
import { Input } from '@/components/Input';
import { MonthYearPicker } from '@/components/MonthYearPicker';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CategoryChips } from '@/features/categories/CategoryChips';
import { useCategories } from '@/features/categories/useCategories';
import { formatDate } from '@/utils/format';
import { FREQUENCY_OPTIONS, POST_OPTIONS } from './recurring.constants';
import { recurringSchema, type RecurringFormValues } from './recurring.schema';
import type { Recurring, RecurringInput } from './recurring.types';
import { toRecurringFormValues, toRecurringInput } from './recurring.utils';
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
  const { data: categories = [] } = useCategories();
  const [showCalendar, setShowCalendar] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RecurringFormValues>({
    resolver: yupResolver(recurringSchema),
    defaultValues: toRecurringFormValues(item),
  });
  const [viewed, setViewed] = useState(() => {
    const [year, month] = toRecurringFormValues(item).nextDate.split('-').map(Number);
    return { year, month };
  });

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.field}>
            <ThemedText type="small" themeColor="textSecondary">
              Nombre
            </ThemedText>
            <Controller
              control={control}
              name="name"
              render={({ field }) => (
                <Input
                  accessibilityLabel="Nombre"
                  placeholder="Netflix, gimnasio, seguro…"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
            <FieldError message={errors.name?.message} />
          </View>

          <View style={styles.field}>
            <ThemedText type="small" themeColor="textSecondary">
              Importe de cada cargo
            </ThemedText>
            <Controller
              control={control}
              name="amount"
              render={({ field }) => (
                <Input
                  accessibilityLabel="Importe en euros"
                  placeholder="0,00 €"
                  keyboardType="decimal-pad"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
            <FieldError message={errors.amount?.message} />
          </View>

          <View style={styles.field}>
            <ThemedText type="small" themeColor="textSecondary">
              Cada cuánto
            </ThemedText>
            <Controller
              control={control}
              name="frequency"
              render={({ field }) => (
                <SegmentedControl
                  accessibilityLabel="Cada cuánto"
                  options={FREQUENCY_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </View>

          <Controller
            control={control}
            name="nextDate"
            render={({ field }) => (
              <View style={styles.field}>
                <ThemedText type="small" themeColor="textSecondary">
                  Próximo cargo
                </ThemedText>
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={`Próximo cargo: ${formatDate(`${field.value}T12:00:00`)}`}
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
              </View>
            )}
          />

          <View style={styles.field}>
            <ThemedText type="small" themeColor="textSecondary">
              Categoría
            </ThemedText>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <CategoryChips
                  categories={categories.filter((category) => category.type === 'EXPENSE')}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <FieldError message={errors.categoryId?.message} />
          </View>

          <Controller
            control={control}
            name="autoPost"
            render={({ field }) => (
              <View style={styles.field}>
                <ThemedText type="small" themeColor="textSecondary">
                  Al llegar el día
                </ThemedText>
                <SegmentedControl
                  accessibilityLabel="Al llegar el día"
                  options={POST_OPTIONS}
                  value={field.value ? 'auto' : 'manual'}
                  onChange={(option) => field.onChange(option === 'auto')}
                />
                <ThemedText type="small" themeColor="textSecondary">
                  {field.value
                    ? 'El gasto aparece en Movimientos sin que hagas nada.'
                    : 'Te preguntamos en Resumen si se ha cobrado, y lo apuntas con un toque.'}
                </ThemedText>
              </View>
            )}
          />

          <FieldError message={submitError} />
          <Button
            label={item ? 'Guardar cambios' : 'Añadir recurrente'}
            loading={isSubmitting}
            onPress={handleSubmit((values) => onSubmit(toRecurringInput(values)))}
          />
          {onDelete && (
            <Button label="Borrar recurrente" variant="secondary" disabled={isSubmitting} onPress={onDelete} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
};
