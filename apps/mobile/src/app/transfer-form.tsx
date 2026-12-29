import { router, useLocalSearchParams } from 'expo-router';

import { TransferForm } from '@/features/accounts/TransferForm';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/accounts'));

const TransferFormScreen = () => {
  const params = useLocalSearchParams<{ fromId?: string; toId?: string }>();
  return <TransferForm fromId={params.fromId} toId={params.toId} onDone={goBack} />;
};

export default TransferFormScreen;
