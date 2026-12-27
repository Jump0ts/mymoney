import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { APPEARANCE_OPTIONS } from '@/features/appearance/appearance.constants';
import { useAppearanceStore } from '@/features/appearance/appearance.store';
import { useAuthStore } from '@/features/auth/auth.store';
import { LockSetting } from '@/features/lock/LockSetting';
import { useTheme } from '@/hooks/use-theme';
import { styles } from '@/screens/tabs/settings.styles';

const SettingsScreen = () => {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const preference = useAppearanceStore((s) => s.preference);
  const setPreference = useAppearanceStore((s) => s.setPreference);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" accessibilityRole="header" style={styles.title}>
            Ajustes
          </ThemedText>

          <Card style={styles.card}>
            <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
              Tu cuenta
            </ThemedText>
            <ThemedText>{user?.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {user?.email}
            </ThemedText>
          </Card>

          <Card style={styles.listCard}>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel="Categorías"
              accessibilityHint="Crear, editar y borrar tus categorías"
              onPress={() => router.push('/categories')}
              style={styles.row}>
              <View style={[styles.rowIcon, { backgroundColor: theme.backgroundSelected }]}>
                <Feather name="tag" size={18} color={theme.text} />
              </View>
              <ThemedText style={styles.rowLabel}>Categorías</ThemedText>
              <Feather name="chevron-right" size={20} color={theme.textSecondary} />
            </AnimatedPressable>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel="Recurrentes"
              accessibilityHint="Suscripciones y recibos que se repiten"
              onPress={() => router.push('/recurring')}
              style={styles.row}>
              <View style={[styles.rowIcon, { backgroundColor: theme.backgroundSelected }]}>
                <Feather name="repeat" size={18} color={theme.text} />
              </View>
              <ThemedText style={styles.rowLabel}>Recurrentes</ThemedText>
              <Feather name="chevron-right" size={20} color={theme.textSecondary} />
            </AnimatedPressable>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel="Análisis y exportar"
              accessibilityHint="En qué gastas más y tus movimientos en CSV"
              onPress={() => router.push('/analysis')}
              style={styles.row}>
              <View style={[styles.rowIcon, { backgroundColor: theme.backgroundSelected }]}>
                <Feather name="bar-chart-2" size={18} color={theme.text} />
              </View>
              <ThemedText style={styles.rowLabel}>Análisis y exportar</ThemedText>
              <Feather name="chevron-right" size={20} color={theme.textSecondary} />
            </AnimatedPressable>
          </Card>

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

          <LockSetting />

          <Button label="Cerrar sesión" variant="secondary" onPress={() => logout()} />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
};

export default SettingsScreen;
