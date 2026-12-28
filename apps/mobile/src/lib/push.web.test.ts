import { getPushDevice, getPushStatus, subscribePush, unsubscribePush } from './push.web';

const DEVICE = { endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'p', auth: 'a' } };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)';

let current: { endpoint: string; unsubscribe: jest.Mock; toJSON: () => typeof DEVICE } | null;
const subscription = () => ({
  endpoint: DEVICE.endpoint,
  unsubscribe: jest.fn(async () => {
    current = null;
    return true;
  }),
  toJSON: () => DEVICE,
});
const pushManager = {
  getSubscription: async () => current,
  subscribe: jest.fn(async () => (current = subscription())),
};
const requestPermission = jest.fn();
const register = jest.fn();
const define = (target: object, name: string, value: unknown) =>
  Object.defineProperty(target, name, { value, configurable: true, writable: true });

const browser = ({ push = true, userAgent = 'Chrome', permission = 'default', touch = 0 } = {}) => {
  define(globalThis, 'window', push ? { PushManager: {}, Notification: {} } : {});
  define(globalThis, 'Notification', { permission, requestPermission });
  define(globalThis, 'navigator', {
    userAgent,
    maxTouchPoints: touch,
    serviceWorker: { getRegistration: async () => ({ pushManager }), ready: Promise.resolve({ pushManager }), register },
  });
};

describe('push.web', () => {
  const { navigator: realNavigator, window: realWindow } = globalThis;
  beforeEach(() => {
    current = null;
    jest.clearAllMocks();
    requestPermission.mockResolvedValue('granted');
    browser();
  });
  afterAll(() => {
    define(globalThis, 'navigator', realNavigator);
    define(globalThis, 'window', realWindow);
  });

  it.each([
    ['install', { push: false, userAgent: IPHONE }],
    ['install', { push: false, userAgent: 'Macintosh; Intel Mac OS X', touch: 5 }],
    ['unsupported', { push: false }],
    ['denied', { permission: 'denied' }],
    ['off', {}],
  ])('%s', async (status, options) => {
    browser(options);
    expect(await getPushStatus()).toBe(status);
  });

  it('activa los avisos y despues los quita', async () => {
    expect(await subscribePush('clave')).toEqual(DEVICE);
    expect(register).toHaveBeenCalledWith('/sw.js');
    expect(pushManager.subscribe).toHaveBeenCalledWith({ userVisibleOnly: true, applicationServerKey: 'clave' });
    expect(await getPushStatus()).toBe('on');
    expect(await getPushDevice()).toEqual(DEVICE);

    expect(await unsubscribePush()).toBe(DEVICE.endpoint);
    expect(await getPushStatus()).toBe('off');
    expect(await unsubscribePush()).toBeNull();
  });

  it('da de baja el alta anterior, que puede ser de otras claves', async () => {
    const old = (current = subscription());
    await subscribePush('clave');
    expect(old.unsubscribe).toHaveBeenCalled();
  });

  it('sin permiso no da nada de alta', async () => {
    requestPermission.mockResolvedValue('denied');
    expect(await subscribePush('clave')).toBeNull();
    expect(register).not.toHaveBeenCalled();
  });
});
