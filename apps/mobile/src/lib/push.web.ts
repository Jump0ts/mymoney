import type { PushDevice, PushStatus } from './push';

const isSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

// Un iPad se presenta como un Mac, pero con pantalla tactil.
const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);

const getSubscription = async () => {
  if (!isSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
};

const toDevice = (subscription: PushSubscription) => subscription.toJSON() as PushDevice;

export const getPushStatus = async (): Promise<PushStatus> => {
  if (!isSupported()) return isIos() ? 'install' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return (await getSubscription()) ? 'on' : 'off';
};

// Este navegador, si ya tiene los avisos activados.
export const getPushDevice = async (): Promise<PushDevice | null> => {
  const subscription = await getSubscription();
  return subscription && toDevice(subscription);
};

// Pide permiso y da de alta el navegador; null si no se concede. Hay que llamarla al pulsar un boton: Safari no deja
// preguntar en otro momento, asi que el permiso va antes que cualquier otra espera.
export const subscribePush = async (publicKey: string): Promise<PushDevice | null> => {
  if ((await Notification.requestPermission()) !== 'granted') return null;
  await navigator.serviceWorker.register('/sw.js');
  const { pushManager } = await navigator.serviceWorker.ready;
  // Uno de antes puede ser de otras claves del servidor, y entonces el alta falla.
  await (await pushManager.getSubscription())?.unsubscribe();
  return toDevice(await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey }));
};

// Devuelve la direccion que se ha dado de baja.
export const unsubscribePush = async (): Promise<string | null> => {
  const subscription = await getSubscription();
  await subscription?.unsubscribe();
  return subscription?.endpoint ?? null;
};
