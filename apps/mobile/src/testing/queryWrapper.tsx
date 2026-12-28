// Solo para tests: un QueryClient nuevo y el `wrapper` que piden render y renderHook.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

export const createQueryWrapper = () => {
  const queryClient = new QueryClient({
    // gcTime infinito: sin temporizadores de limpieza que mantengan vivo el proceso de jest tras los tests.
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
};
