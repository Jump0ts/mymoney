export interface ReminderSettings {
  // null: el servidor no tiene las claves para mandar avisos.
  publicKey: string | null;
  hour: number;
  hideAmounts: boolean;
  // En cuantos navegadores del usuario estan activados.
  devices: number;
}
