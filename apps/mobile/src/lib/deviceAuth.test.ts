import * as LocalAuthentication from 'expo-local-authentication';

import { authenticate, hasDeviceLock } from './deviceAuth';

jest.mock('expo-local-authentication', () => ({
  authenticateAsync: jest.fn(),
  getEnrolledLevelAsync: jest.fn(),
  SecurityLevel: { NONE: 0, SECRET: 1 },
}));

const mockedAuth = jest.mocked(LocalAuthentication.authenticateAsync);
const mockedLevel = jest.mocked(LocalAuthentication.getEnrolledLevelAsync);

describe('deviceAuth', () => {
  it('solo da por bueno un exito', async () => {
    mockedAuth.mockResolvedValueOnce({ success: true });
    expect(await authenticate('Abrir')).toBe(true);

    mockedAuth.mockResolvedValueOnce({ success: false, error: 'user_cancel' });
    expect(await authenticate('Abrir')).toBe(false);

    mockedAuth.mockRejectedValueOnce(new Error('sin modulo'));
    expect(await authenticate('Abrir')).toBe(false);
  });

  it('un PIN basta como bloqueo del telefono; nada o un error, no', async () => {
    mockedLevel.mockResolvedValueOnce(LocalAuthentication.SecurityLevel.SECRET);
    expect(await hasDeviceLock()).toBe(true);

    mockedLevel.mockResolvedValueOnce(LocalAuthentication.SecurityLevel.NONE);
    expect(await hasDeviceLock()).toBe(false);

    mockedLevel.mockRejectedValueOnce(new Error('sin modulo'));
    expect(await hasDeviceLock()).toBe(false);
  });
});
