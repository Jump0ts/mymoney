import { Card } from '@/components/Card';
import { ThemedText } from '@/components/themed-text';
import { useAccounts, useSetPaymentAccount } from '@/features/accounts/useAccounts';
import { CategoryChips } from '@/features/categories/CategoryChips';
import { styles } from '@/features/lock/LockSetting.styles';
import { errorMessage } from '@/lib/api';
import { notify } from '@/utils/alert';

// A que cuenta o tarjeta van los pagos detectados en el movil. Con una sola no hay nada que elegir.
export const PaymentAccountSetting = () => {
  const { data } = useAccounts();
  const setAccount = useSetPaymentAccount();
  const roots = data?.accounts.filter(({ parentId }) => !parentId) ?? [];
  if (roots.length < 2) return null;

  const current = roots.find(({ isPayment }) => isPayment) ?? roots.find(({ isMain }) => isMain);
  // Mientras se guarda ya se ve la elegida.
  const shown = setAccount.isPending ? setAccount.variables : current?.id;

  return (
    <Card style={styles.card}>
      <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
        Pagos del móvil
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        La cuenta o tarjeta que usas al pagar con el móvil. Los pagos detectados vienen con ella puesta, y puedes cambiarla
        en cada uno.
      </ThemedText>
      <CategoryChips
        accessibilityLabel="Cuenta de los pagos del móvil"
        categories={roots}
        value={shown ?? ''}
        onChange={(id) => {
          if (id !== shown) setAccount.mutate(id, { onError: (err) => notify('No se pudo guardar', errorMessage(err)) });
        }}
      />
    </Card>
  );
};
