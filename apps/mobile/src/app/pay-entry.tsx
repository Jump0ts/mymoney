import { router, Stack, useLocalSearchParams } from 'expo-router';

import type { PayEntryParams } from '@/features/budgets/budgets.utils';
import { PayEntry } from '@/features/budgets/PayEntry';

const PayEntryScreen = () => {
  const params = useLocalSearchParams<PayEntryParams>();

  return (
    <>
      {/* En un sobre no se "marca como pagada" nada: se apunta un gasto mas. */}
      {Boolean(params.envelope) && <Stack.Screen options={{ title: 'Añadir gasto' }} />}
      {Boolean(params.refund) && <Stack.Screen options={{ title: 'Marcar como cobrada' }} />}
      {Boolean(params.transfer) && <Stack.Screen options={{ title: 'Apuntar traspaso' }} />}
      <PayEntry params={params} onDone={router.back} />
    </>
  );
};

export default PayEntryScreen;
