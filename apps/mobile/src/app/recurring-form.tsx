import { router, useLocalSearchParams } from 'expo-router';

import { EditRecurring } from '@/features/recurring/EditRecurring';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/recurring'));

const RecurringFormScreen = () => {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <EditRecurring id={id} onDone={goBack} />;
};

export default RecurringFormScreen;
