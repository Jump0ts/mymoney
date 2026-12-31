import { yupResolver } from '@hookform/resolvers/yup';
import { useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import { AmountInput } from '@/components/AmountInput';
import { Button } from '@/components/Button';
import { FieldError } from '@/components/FieldError';
import { FormSheet } from '@/components/FormSheet';
import { ThemedText } from '@/components/themed-text';
import { errorMessage } from '@/lib/api';
import { confirmHaptic } from '@/lib/haptics';
import { formatMoney, toAmountText } from '@/utils/format';
import { payTransferSchema } from './budgets.schema';
import { parseAmountInput, type PayEntryParams } from './budgets.utils';
import { styles } from './PayEntryForm.styles';
import { usePayTransfer } from './useBudgets';

// Hoja de "marcar como pagada" de una linea que es un traspaso: lo apunta con el importe real. Sin categoria, porque no es
// un gasto.
export const PayTransfer = ({ params, onDone }: { params: PayEntryParams; onDone: () => void }) => {
  const pay = usePayTransfer();
  // Un doble toque llega antes de que el boton se desactive: el segundo dejaba la hoja abierta con un error.
  const sending = useRef(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: yupResolver(payTransferSchema), defaultValues: { amount: toAmountText(params.amount) } });

  const submit = ({ amount }: { amount: string }) => {
    if (sending.current) return;
    sending.current = true;
    pay.mutate(
      { entryId: params.entryId, amount: parseAmountInput(amount)! },
      {
        onSuccess: () => {
          confirmHaptic();
          onDone();
        },
        onError: () => {
          sending.current = false;
        },
      },
    );
  };

  return (
    <FormSheet>
      <View style={styles.field}>
        <ThemedText type="subtitle" accessibilityRole="header">
          {params.name}
        </ThemedText>
        <ThemedText>{params.transfer}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Previsto {formatMoney(params.amount)}
        </ThemedText>
      </View>

      <View style={styles.field}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <AmountInput
              testID="pay-transfer-amount"
              accessibilityLabel="Importe traspasado en euros"
              keyboardType="decimal-pad"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
        <FieldError message={errors.amount?.message} />
      </View>

      <ThemedText type="small" themeColor="textSecondary">
        MyMoney no mueve tu dinero: haz el traspaso en el banco y apúntalo aquí. No cuenta como gasto ni como ingreso.
      </ThemedText>

      <FieldError message={pay.error && errorMessage(pay.error)} />
      <Button testID="pay-transfer-submit" label="Apuntar traspaso" loading={pay.isPending} onPress={() => void handleSubmit(submit)()} />
    </FormSheet>
  );
};
