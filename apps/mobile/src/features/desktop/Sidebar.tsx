import { Feather } from '@expo/vector-icons';
import { Link, usePathname, type Href } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { openForm } from './sidePanel.store';
import { styles } from './Sidebar.styles';

interface NavItem {
  href: Href & string;
  label: string;
  icon: ComponentProps<typeof Feather>['name'];
}

const MAIN_ITEMS: NavItem[] = [
  { href: '/', label: 'Resumen', icon: 'home' },
  { href: '/transactions', label: 'Movimientos', icon: 'list' },
  { href: '/budgets', label: 'Presupuesto', icon: 'pie-chart' },
  { href: '/accounts', label: 'Cuentas', icon: 'credit-card' },
  { href: '/recurring', label: 'Recurrentes', icon: 'repeat' },
  { href: '/analysis', label: 'Análisis', icon: 'bar-chart-2' },
  { href: '/categories', label: 'Categorías', icon: 'tag' },
];

const SETTINGS_ITEM: NavItem = { href: '/settings', label: 'Ajustes', icon: 'settings' };

// Las que viven dentro de las pestañas; las demas se apilan encima.
const TAB_PATHS = ['/', '/transactions', '/budgets', '/settings'];

const SidebarLink = ({ href, label, icon, pathname }: NavItem & { pathname: string }) => {
  const theme = useTheme();
  const current = pathname === href;
  const [hovered, setHovered] = useState(false);
  const color = current || hovered ? 'text' : 'textSecondary';

  return (
    // Desde una pantalla apilada, dismissTo vuelve a las pestañas o la sustituye, en vez de apilar otra en cada clic.
    // Desde una pestaña no sirve: el navegador de pestañas no entiende esa accion y el enlace no haria nada.
    <Link href={href} dismissTo={!TAB_PATHS.includes(pathname)} asChild>
      <AnimatedPressable
        accessibilityLabel={label}
        hitSlop={0}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        {...(current && { 'aria-current': 'page' })}
        // Link con asChild no admite un array de estilos.
        style={StyleSheet.flatten([styles.item, current && { backgroundColor: theme.backgroundElement }])}>
        <Feather name={icon} size={18} color={theme[color]} />
        <ThemedText type={current ? 'smallBold' : 'small'} themeColor={color}>
          {label}
        </ThemedText>
      </AnimatedPressable>
    </Link>
  );
};

// La navegacion en escritorio: sustituye a la barra de abajo y lleva a la vista lo que en el movil cuelga de Ajustes.
export const Sidebar = () => {
  const theme = useTheme();
  const pathname = usePathname();

  return (
    <View role="navigation" aria-label="Principal" style={[styles.sidebar, { borderRightColor: theme.border }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="subtitle" style={styles.brand}>
          MyMoney
        </ThemedText>
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel="Añadir movimiento"
          testID="sidebar-add"
          hitSlop={0}
          onPress={() => openForm({ pathname: '/add-transaction' })}
          style={[styles.item, styles.add, { backgroundColor: theme.hero }]}>
          <Feather name="plus" size={18} color={theme.accent} />
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            Añadir
          </ThemedText>
        </AnimatedPressable>
        {MAIN_ITEMS.map((item) => (
          <SidebarLink key={item.href} {...item} pathname={pathname} />
        ))}
        <View style={styles.spacer} />
        <SidebarLink {...SETTINGS_ITEM} pathname={pathname} />
      </ScrollView>
    </View>
  );
};
