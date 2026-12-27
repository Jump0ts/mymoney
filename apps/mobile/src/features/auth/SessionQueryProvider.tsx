import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { useResetWhenChanged } from '@/hooks/useResetWhenChanged';
import { createQueryClient } from '@/lib/queryClient';
import { useAuthStore } from './auth.store';

// Cache nueva en cada sesion: las claves no llevan el id de usuario. No basta con vaciarla en `logout`: una mutacion
// en vuelo de la cuenta anterior puede escribir despues, y asi lo hace en su propio cliente, ya fuera de uso.
const SessionQueryProvider = ({ children }: { children: ReactNode }) => {
  const token = useAuthStore((s) => s.token);
  const [client, setClient] = useState(createQueryClient);
  useResetWhenChanged(token ?? '', () => setClient(createQueryClient()));

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

export default SessionQueryProvider;
