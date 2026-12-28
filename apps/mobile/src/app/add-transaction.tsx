import { router, useLocalSearchParams } from 'expo-router';

import { AddTransaction } from '@/features/transactions/AddTransaction';

// Abierta por enlace directo (web) no hay pantalla anterior a la que volver.
const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

const AddTransactionScreen = () => {
  const { groupId, date, paymentId } = useLocalSearchParams<{ groupId?: string; date?: string; paymentId?: string }>();
  return <AddTransaction groupId={groupId} date={date} paymentId={paymentId} onDone={goBack} />;
};

export default AddTransactionScreen;
