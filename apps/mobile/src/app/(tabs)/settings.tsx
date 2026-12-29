import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/themed-text';
import { DESKTOP_COLUMNS } from '@/constants/desktop';
import { APPEARANCE_OPTIONS } from '@/features/appearance/appearance.constants';
import { useAppearanceStore } from '@/features/appearance/appearance.store';
import { useAuthStore } from '@/features/auth/auth.store';
import { LockSetting } from '@/features/lock/LockSetting';
import { IphonePaymentSetting } from '@/features/payments/IphonePaymentSetting';
import { PaymentAccountSetting } from '@/features/payments/PaymentAccountSetting';
import { PaymentSetting } from '@/features/payments/PaymentSetting';
import { ReminderSetting } from '@/features/reminders/ReminderSetting';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/hooks/use-theme';
import { unsubscribePush } from '@/lib/push';
import { styles } from '@/screens/tabs/settings.styles';

const LINKS = [
  { label: 'Cuentas', hint: 'Cuánto tienes en cada una y en sus apartados', icon: 'credit-card', href: '/accounts' },
  { label: 'Categorías', hint: 'Crear, editar y borrar tus categorías', icon: 'tag', href: '/categories' },
  { label: 'Recurrentes', hint: 'Nómina, suscripciones y recibos que se repiten', icon: 'repeat', href: '/recurring' },
  {
    label: 'Análisis y exportar',
    hint: 'En qué gastas más y tus movimientos en CSV',
    icon: 'bar-chart-2',
    href: '/analysis',
  },
] as const;

const SettingsScreen = () => {
  const theme = useTheme();
  const isDesktop = useIsDesktop();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const preference = useAppearanceStore((s) => s.preference);
  const setPreference = useAppearanceStore((s) => s.setPreference);

  // Quien cierra sesion no quiere que sus cobros sigan saliendo en este dispositivo. Si falla, se sale igual.
  const handleLogout = async () => {
    await unsubscribePush().catch(() => undefined);
    await logout();
  };

  return (
    <Screen>
      <ThemedText type="heading" accessibilityRole="header" style={styles.title}>
        Ajustes
      </ThemedText>

      <View style={isDesktop ? DESKTOP_COLUMNS : styles.sections}>
        <Card style={styles.card}>
          <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
            Tu cuenta
          </ThemedText>
          <ThemedText>{user?.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {user?.email}
          </ThemedText>
        </Card>

        {/* En escritorio estas secciones ya estan en el menu lateral. */}
        {!isDesktop && (
          <Card style={styles.listCard}>
            {LINKS.map(({ label, hint, icon, href }) => (
              <AnimatedPressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityHint={hint}
                onPress={() => router.push(href)}
                style={styles.row}>
                <View style={[styles.rowIcon, { backgroundColor: theme.backgroundSelected }]}>
                  <Feather name={icon} size={18} color={theme.text} />
                </View>
                <ThemedText style={styles.rowLabel}>{label}</ThemedText>
                <Feather name="chevron-right" size={20} color={theme.textSecondary} />
              </AnimatedPressable>
            ))}
          </Card>
        )}

        <Card style={styles.card}>
          <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
            Tema
          </ThemedText>
          <SegmentedControl
            accessibilityLabel="Tema"
            options={APPEARANCE_OPTIONS}
            value={preference}
            onChange={(next) => void setPreference(next)}
          />
        </Card>

        <ReminderSetting />

        <LockSetting />

        <PaymentSetting />

        <IphonePaymentSetting />

        <PaymentAccountSetting />

        <Button label="Cerrar sesión" variant="secondary" onPress={() => void handleLogout()} />
      </View>
    </Screen>
  );
};

export default SettingsScreen;
