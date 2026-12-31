import { router, useLocalSearchParams } from 'expo-router';

import { MonthStartForm } from '@/features/months/MonthStartForm';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

const MonthStartScreen = () => {
  const params = useLocalSearchParams<{ year?: string; month?: string }>();
  return <MonthStartForm {...params} onDone={goBack} />;
};

export default MonthStartScreen;
