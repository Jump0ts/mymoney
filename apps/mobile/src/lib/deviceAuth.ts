import * as LocalAuthentication from 'expo-local-authentication';

// El telefono tiene huella, cara, PIN o patron: algo con lo que pedir que se identifique quien lo usa.
export const hasDeviceLock = async (): Promise<boolean> => {
  try {
    return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
};

// Huella o cara; si fallan, el sistema ofrece el codigo del telefono. Cancelar o un error cuentan como "no".
export const authenticate = async (promptMessage: string): Promise<boolean> => {
  try {
    return (await LocalAuthentication.authenticateAsync({ promptMessage, cancelLabel: 'Cancelar' })).success;
  } catch {
    return false;
  }
};
