import { useEffect, type ReactNode } from 'react';
import { AppState, Platform, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';

import { useAuthStore } from '@/features/auth/auth.store';
import { LOCK_GRACE_MS } from './lock.constants';
import { useLockStore } from './lock.store';
import { styles } from './LockGate.styles';
import { LockScreen } from './LockScreen';

// Tapa la app en vez de desmontarla: al desbloquear se sigue donde se estaba, con el formulario a medias incluido.
export const LockGate = ({ children }: { children: ReactNode }) => {
  const hasSession = useAuthStore((s) => !!s.token);
  const locked = useLockStore((s) => s.locked);
  const lock = useLockStore((s) => s.lock);
  const unlock = useLockStore((s) => s.unlock);
  const isCovered = hasSession && locked;

  // Sin sesion no hay nada que proteger, y quien acaba de escribir su contrasena ya se ha identificado.
  useEffect(() => {
    if (!hasSession) unlock();
  }, [hasSession, unlock]);

  useEffect(() => {
    let leftAt: number | null = null;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt = Date.now();
      if (state !== 'active' || leftAt === null) return;
      if (Date.now() - leftAt >= LOCK_GRACE_MS) lock();
      leftAt = null;
    });
    return () => subscription.remove();
  }, [lock]);

  return (
    <>
      <View
        testID="lock-content"
        style={styles.content}
        accessibilityElementsHidden={isCovered}
        importantForAccessibility={isCovered ? 'no-hide-descendants' : 'auto'}>
        {children}
      </View>
      {/* En iOS los modales nativos van por encima de la vista raiz: solo una ventana propia los tapa. */}
      {isCovered &&
        (Platform.OS === 'ios' ? (
          <FullWindowOverlay unstable_accessibilityContainerViewIsModal>
            <LockScreen />
          </FullWindowOverlay>
        ) : (
          <LockScreen />
        ))}
    </>
  );
};
