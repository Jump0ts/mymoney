export interface PushDevice {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

// install: en iPhone los avisos solo existen con la web añadida a la pantalla de inicio.
export type PushStatus = 'unsupported' | 'install' | 'denied' | 'off' | 'on';

// Los avisos llegan por la web (push.web.ts); la app nativa no los tiene.
export const getPushStatus = async (): Promise<PushStatus> => 'unsupported';
export const getPushDevice = async (): Promise<PushDevice | null> => null;
export const subscribePush = async (_publicKey: string): Promise<PushDevice | null> => null;
export const unsubscribePush = async (): Promise<string | null> => null;
