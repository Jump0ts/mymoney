import { router, useLocalSearchParams } from 'expo-router';

import { EditAccount } from '@/features/accounts/EditAccount';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/accounts'));

const AccountFormScreen = () => {
  const params = useLocalSearchParams<{ id?: string; parentId?: string }>();
  return <EditAccount id={params.id} parentId={params.parentId} onDone={goBack} />;
};

export default AccountFormScreen;
