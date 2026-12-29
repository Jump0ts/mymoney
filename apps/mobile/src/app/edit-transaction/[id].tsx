import { router, useLocalSearchParams } from 'expo-router';

import { EditTransaction } from '@/features/transactions/EditTransaction';

// Si se entra por enlace directo (sin pantalla anterior en la pila), router.back() falla con "GO_BACK was not handled"
// y deja la pantalla en blanco; en ese caso se manda a la lista en vez de intentar volver.
const goBack = () => (router.canGoBack() ? router.back() : router.replace('/transactions'));

const EditTransactionScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditTransaction id={id} onDone={goBack} />;
};

export default EditTransactionScreen;
