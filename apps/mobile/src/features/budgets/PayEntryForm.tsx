import { yupResolver } from '@hookform/resolvers/yup';
import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { AmountInput } from '@/components/AmountInput';
import { Button } from '@/components/Button';
import { FieldError } from '@/components/FieldError';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CategoryChips } from '@/features/categories/CategoryChips';
import { useCategories } from '@/features/categories/useCategories';
import { formatMoney, toAmountText } from '@/utils/format';
import { payEntrySchema, type PayEntryFormValues } from './budgets.schema';
import { styles } from './PayEntryForm.styles';

interface PayEntryFormProps {
  // Linea que se paga: su nombre encabeza la hoja y el importe previsto es el que se propone.
  entryName: string;
  plannedAmount: string;
  // Solo en un sobre: lo gastado hasta ahora. La hoja apunta entonces un gasto nuevo (importe vacio) y muestra cuanto
  // queda del sobre, en vez de proponer el importe previsto.
  spentAmount?: string;
  // Solo en un reembolso: la hoja registra lo que te devuelven (importe cobrado) en vez de un pago. Va en una
  // categoria de gasto, la del gasto que compensa. `plannedAmount` llega sin signo.
  refund?: boolean;
  // Categoria sugerida (la del ultimo pago de esta misma linea); vacia la primera vez.
  defaultCategoryId?: string;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (values: PayEntryFormValues) => void;
}

export const PayEntryForm = ({
  entryName,
  plannedAmount,
  spentAmount,
  refund = false,
  defaultCategoryId,
  isSubmitting,
  submitError,
  onSubmit,
}: PayEntryFormProps) => {
  const { data: categories } = useCategories();
  const isEnvelope = spentAmount !== undefined;

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PayEntryFormValues>({
    resolver: yupResolver(payEntrySchema),
    defaultValues: { categoryId: defaultCategoryId ?? '', amount: isEnvelope ? '' : toAmountText(plannedAmount) },
  });

  // Un pago y un reembolso van en categorias de gasto: el reembolso resta de la del gasto que compensa.
  const paymentCategories = useMemo(() => categories?.filter((c) => c.type === 'EXPENSE') ?? [], [categories]);

  // Ya cargadas y ninguna del tipo que hace falta (mientras cargan no se avisa de nada).
  const noCategories = Boolean(categories) && paymentCategories.length === 0;

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.field}>
            <ThemedText type="subtitle" accessibilityRole="header">
              {entryName}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {isEnvelope
                ? `Gastado ${formatMoney(spentAmount)} de ${formatMoney(plannedAmount)}`
                : refund
                  ? `Reembolso previsto ${formatMoney(plannedAmount)}`
                  : `Previsto ${formatMoney(plannedAmount)}`}
            </ThemedText>
          </View>

          <View style={styles.field}>
            <Controller
              control={control}
              name="amount"
              render={({ field }) => (
                <AmountInput
                  testID="pay-entry-amount"
                  accessibilityLabel={
                    isEnvelope ? 'Importe del gasto en euros' : refund ? 'Importe recibido en euros' : 'Importe pagado en euros'
                  }
                  autoFocus={isEnvelope}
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
              Categoría
            </ThemedText>
            {noCategories ? (
              // Sin categorias del tipo que toca no hay nada que elegir: el aviso va solo, no dentro de un grupo vacio.
              <ThemedText type="small" themeColor="textSecondary">
                {refund
                  ? 'No tienes categorías de gasto: crea una en Categorías para registrar el reembolso.'
                  : 'No tienes categorías de gasto: crea una en Categorías para registrar el pago.'}
              </ThemedText>
            ) : (
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <CategoryChips categories={paymentCategories} value={field.value} onChange={field.onChange} />
                )}
              />
            )}
            <FieldError message={errors.categoryId?.message} />
          </View>

          <FieldError message={submitError} />

          <Button
            testID="pay-entry-submit"
            label={isEnvelope ? 'Añadir gasto' : refund ? 'Marcar como cobrada' : 'Marcar como pagada'}
            loading={isSubmitting}
            onPress={handleSubmit(onSubmit)}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
};
