import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BackTitle } from '@/components/BackTitle';
import { Button } from '@/components/Button';
import { LoadError } from '@/components/LoadError';
import { Screen } from '@/components/Screen';
import { Skeleton } from '@/components/Skeleton';
import { ThemedText } from '@/components/themed-text';
import { DESKTOP_COLUMNS } from '@/constants/desktop';
import { CONTENT_FADE_IN } from '@/constants/motion';
import { AccountCard } from '@/features/accounts/AccountCard';
import { accountTotals, isBankAccount, withPots } from '@/features/accounts/accounts.utils';
import { CreditCardCard } from '@/features/accounts/CreditCardCard';
import { TransferList } from '@/features/accounts/TransferList';
import { useAccounts } from '@/features/accounts/useAccounts';
import { openForm } from '@/features/desktop/sidePanel.store';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/hooks/use-theme';
import { styles } from '@/screens/accounts.styles';
import { formatMoney } from '@/utils/format';

const AccountsScreen = () => {
  const theme = useTheme();
  const isDesktop = useIsDesktop();
  const { data, isLoading, isError, refetch } = useAccounts();
  const { accounts, transfers } = data ?? { accounts: [], transfers: [] };
  const totals = accountTotals(accounts);
  const hasAccounts = accounts.length > 0;

  return (
    <Screen>
      <BackTitle title="Cuentas" backLabel="Volver a Ajustes" fallback="/settings" />

      {isLoading && <Skeleton height={200} width="100%" />}

      {isError && <LoadError message="No se pudieron cargar tus cuentas." onRetry={() => void refetch()} />}

      {data && !hasAccounts && (
        <ThemedText themeColor="textSecondary">
          Añade tu cuenta con el saldo que tiene ahora: cada gasto que apuntes se restará y cada ingreso se sumará.
        </ThemedText>
      )}

      {data && (
        <Animated.View entering={CONTENT_FADE_IN} style={isDesktop && hasAccounts ? DESKTOP_COLUMNS : styles.sections}>
          <View style={styles.sections}>
            {hasAccounts && (
              <View style={[styles.hero, { backgroundColor: theme.hero }]} accessible>
                <ThemedText type="small" style={{ color: theme.heroTextSecondary }}>
                  Tienes en total
                </ThemedText>
                <ThemedText type="title" style={{ color: theme.heroText }}>
                  {formatMoney(totals.total)}
                </ThemedText>
                {totals.inPots !== 0 && (
                  <ThemedText type="small" style={{ color: theme.heroTextSecondary }}>
                    {formatMoney(totals.available)} disponibles y {formatMoney(totals.inPots)} en apartados
                  </ThemedText>
                )}
                {totals.owed > 0 && (
                  <ThemedText type="small" style={{ color: theme.heroTextSecondary }}>
                    Debes {formatMoney(totals.owed)} en tarjetas
                  </ThemedText>
                )}
              </View>
            )}
            {accounts.length > 1 && (
              <Button label="Apuntar traspaso" onPress={() => openForm({ pathname: '/transfer-form' })} />
            )}
            <Button
              label="Añadir cuenta"
              variant={hasAccounts ? 'secondary' : 'primary'}
              onPress={() => openForm({ pathname: '/account-form' })}
            />
            {accounts.some(isBankAccount) && (
              <Button
                label="Añadir tarjeta de crédito"
                variant="secondary"
                onPress={() => openForm({ pathname: '/account-form', params: { card: 'true' } })}
              />
            )}
          </View>

          {hasAccounts && (
            <View style={styles.sections}>
              {withPots(accounts).map((group) => (
                <AccountCard key={group.account.id} {...group} />
              ))}
              {accounts.map(
                (account) =>
                  account.card && <CreditCardCard key={account.id} account={account} card={account.card} accounts={accounts} />,
              )}
              {transfers.length > 0 && (
                <>
                  <ThemedText type="smallBold" accessibilityRole="header">
                    Últimos traspasos
                  </ThemedText>
                  <TransferList accounts={accounts} transfers={transfers} />
                </>
              )}
            </View>
          )}
        </Animated.View>
      )}
    </Screen>
  );
};

export default AccountsScreen;
