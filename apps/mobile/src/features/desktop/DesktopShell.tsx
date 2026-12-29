import { usePathname } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { View } from 'react-native';

import { useIsDesktop } from '@/hooks/useIsDesktop';
import { sectionTitle } from '@/web/documentTitle';
import { PanelForm } from './PanelForm';
import { SidePanel } from './SidePanel';
import { useSidePanelStore } from './sidePanel.store';
import { Sidebar } from './Sidebar';
import { styles } from './DesktopShell.styles';

// Envuelve a las pantallas. En una ventana ancha pone el menu a la izquierda y, al abrir un formulario, su panel a la
// derecha; en el movil no pinta nada mas que ellas. `children` ocupa siempre el mismo sitio del arbol: al cambiar el
// ancho de la ventana no se vuelven a montar.
export const DesktopShell = ({ hasSession, children }: { hasSession: boolean; children: ReactNode }) => {
  const isDesktop = useIsDesktop();
  const pathname = usePathname();
  const form = useSidePanelStore((s) => s.form);
  const openedCount = useSidePanelStore((s) => s.openedCount);
  const close = useSidePanelStore((s) => s.close);

  // El formulario pertenece a la seccion desde la que se abrio, y nunca sobrevive a la sesion.
  useEffect(() => close, [pathname, hasSession, close]);

  return (
    <View style={styles.shell}>
      {isDesktop && hasSession && <Sidebar />}
      <View role="main" style={styles.main}>{children}</View>
      {form && hasSession && (
        <SidePanel
          key={openedCount}
          title={sectionTitle(form.pathname, form.params) ?? ''}
          covers={!isDesktop}
          onClose={close}>
          <PanelForm form={form} onDone={close} />
        </SidePanel>
      )}
    </View>
  );
};
