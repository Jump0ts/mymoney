import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuthStore } from '@/features/auth/auth.store';
import { apiRequest } from '@/lib/api';
import { getPushDevice, getPushStatus, type PushDevice, subscribePush, unsubscribePush } from '@/lib/push';
import type { ReminderSettings } from './reminders.types';

const SETTINGS_KEY = ['reminders'] as const;
const STATUS_KEY = ['push-status'] as const;

export const useReminderSettings = () =>
  useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: () => apiRequest<{ settings: ReminderSettings }>('/api/reminders'),
    select: (data) => data.settings,
  });

// Como estan los avisos en este navegador. Sin guardar: el permiso se cambia fuera de la app.
export const usePushStatus = () => useQuery({ queryKey: STATUS_KEY, queryFn: getPushStatus, staleTime: 0 });

export const useUpdateReminders = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: Partial<Pick<ReminderSettings, 'hour' | 'hideAmounts'>>) =>
      apiRequest<{ settings: ReminderSettings }>('/api/reminders', { method: 'PATCH', body: changes }),
    onSuccess: (data) => queryClient.setQueryData(SETTINGS_KEY, data),
  });
};

const saveDevice = (device: PushDevice) => apiRequest<void>('/api/reminders/devices', { method: 'PUT', body: device });

// Activa (con la clave del servidor) o desactiva los avisos en este navegador.
export const useTogglePush = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (publicKey: string | null) => {
      if (!publicKey) {
        const endpoint = await unsubscribePush();
        if (endpoint) await apiRequest<void>('/api/reminders/devices', { method: 'DELETE', body: { endpoint } });
        return;
      }
      const device = await subscribePush(publicKey);
      if (!device) return;
      try {
        await saveDevice(device);
      } catch (error) {
        // Sin el servidor no llegaria ninguno: que no parezca activado.
        await unsubscribePush();
        throw error;
      }
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: SETTINGS_KEY }),
        queryClient.invalidateQueries({ queryKey: STATUS_KEY }),
      ]),
  });
};

export const useTestReminder = () =>
  useMutation({ mutationFn: () => apiRequest<{ sent: number }>('/api/reminders/test', { method: 'POST' }) });

// Al abrir la app se vuelve a apuntar este navegador a la cuenta que hay dentro: si la sesion caduco y ha entrado otra
// persona, deja de recibir los avisos de la anterior.
export const useKeepPushDevice = () => {
  const userId = useAuthStore((s) => s.user?.id);
  useEffect(() => {
    if (!userId) return;
    getPushDevice()
      .then((device) => device && saveDevice(device))
      // Sin conexion no pasa nada: se repite la proxima vez que se abra.
      .catch(() => undefined);
  }, [userId]);
};
