import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { AddTabButton } from '@/components/AddTabButton';
import { tabBarLabelStyle } from '@/constants/tab-bar';
import { useKeepPushDevice } from '@/features/reminders/useReminders';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/hooks/use-theme';

const TabsLayout = () => {
  const theme = useTheme();
  const isDesktop = useIsDesktop();
  useKeepPushDevice();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.text,
        tabBarInactiveTintColor: theme.textSecondary,
        // En escritorio navega el menu lateral (DesktopShell).
        tabBarStyle: isDesktop
          ? { display: 'none' }
          : { backgroundColor: theme.backgroundElement, borderTopColor: theme.border },
        tabBarLabelStyle,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Resumen',
          tabBarIcon: ({ color, size }) => <Feather name="home" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Movimientos',
          tabBarIcon: ({ color, size }) => <Feather name="list" color={color} size={size} />,
        }}
      />
      <Tabs.Screen name="add" options={{ title: 'Añadir', tabBarButton: () => <AddTabButton /> }} />
      <Tabs.Screen
        name="budgets"
        options={{
          title: 'Presupuesto',
          tabBarIcon: ({ color, size }) => <Feather name="pie-chart" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ color, size }) => <Feather name="settings" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
};

export default TabsLayout;
