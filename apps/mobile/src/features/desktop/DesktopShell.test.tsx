import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useIsDesktop } from '@/hooks/useIsDesktop';
import { DesktopShell } from './DesktopShell';
import { useSidePanelStore } from './sidePanel.store';

let mockPathname = '/';
const mockLink = jest.fn();

jest.mock('expo-router', () => ({
  usePathname: () => mockPathname,
  router: { push: jest.fn() },
  Link: ({ children, ...props }: { children: React.ReactNode; href: string }) => {
    mockLink(props);
    return children;
  },
}));
jest.mock('@/hooks/useIsDesktop', () => ({ useIsDesktop: jest.fn(), isDesktopWidth: () => true }));
jest.mock('./usePanelFocus', () => ({ usePanelFocus: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));
jest.mock('./PanelForm', () => {
  const { Text: MockText } = jest.requireActual('react-native');
  return { PanelForm: ({ onDone }: { onDone: () => void }) => <MockText onPress={onDone}>Formulario</MockText> };
});

const shell = (hasSession = true) => (
  <DesktopShell hasSession={hasSession}>
    <Text>Pantalla</Text>
  </DesktopShell>
);

// El panel solo existe en la web y escucha Escape en el documento: aqui basta con eso.
const listeners = new Map<string, (event: { key: string }) => void>();
const fakeDocument = {
  addEventListener: (type: string, listener: (event: { key: string }) => void) => listeners.set(type, listener),
  removeEventListener: (type: string) => listeners.delete(type),
};

describe('DesktopShell', () => {
  beforeAll(() => Object.assign(globalThis, { document: fakeDocument }));
  afterAll(() => Reflect.deleteProperty(globalThis, 'document'));
  beforeEach(() => {
    mockPathname = '/';
    mockLink.mockClear();
    jest.mocked(useIsDesktop).mockReturnValue(true);
    useSidePanelStore.setState({ form: null, openedCount: 0 });
  });

  const openAdd = () => act(() => useSidePanelStore.getState().open({ pathname: '/add-transaction' }));

  it('en el movil solo pinta la pantalla', () => {
    jest.mocked(useIsDesktop).mockReturnValue(false);

    render(shell());

    expect(screen.getByText('Pantalla')).toBeTruthy();
    expect(screen.queryByTestId('sidebar-add')).toBeNull();
  });

  it('sin sesion no hay menu', () => {
    render(shell(false));

    expect(screen.queryByTestId('sidebar-add')).toBeNull();
  });

  it('marca en el menu la seccion abierta', () => {
    mockPathname = '/recurring';

    render(shell());

    expect(screen.getByLabelText('Recurrentes').props['aria-current']).toBe('page');
    expect(screen.getByLabelText('Resumen').props['aria-current']).toBeUndefined();
  });

  it('entre pestañas navega normal: dismissTo ahi no hace nada', () => {
    render(shell());

    expect(mockLink).toHaveBeenCalledWith(expect.objectContaining({ href: '/transactions', dismissTo: false }));
  });

  it('desde una pantalla apilada no apila otra', () => {
    mockPathname = '/categories';

    render(shell());

    expect(mockLink).toHaveBeenCalledWith(expect.objectContaining({ href: '/transactions', dismissTo: true }));
  });

  it('"Añadir" abre el formulario al lado, con su titulo y sin quitar la pantalla', () => {
    render(shell());

    fireEvent.press(screen.getByTestId('sidebar-add'));

    expect(screen.getByText('Nuevo movimiento')).toBeTruthy();
    expect(screen.getByText('Formulario')).toBeTruthy();
    expect(screen.getByText('Pantalla')).toBeTruthy();
  });

  it('se cierra con su boton, con Escape y al guardar', () => {
    render(shell());

    openAdd();
    fireEvent.press(screen.getByTestId('side-panel-close'));
    expect(screen.queryByText('Formulario')).toBeNull();

    openAdd();
    act(() => listeners.get('keydown')?.({ key: 'Escape' }));
    expect(screen.queryByText('Formulario')).toBeNull();

    openAdd();
    fireEvent.press(screen.getByText('Formulario'));
    expect(screen.queryByText('Formulario')).toBeNull();
  });

  it('se cierra al cambiar de seccion', () => {
    render(shell());
    openAdd();

    mockPathname = '/budgets';
    screen.rerender(shell());

    expect(screen.queryByText('Formulario')).toBeNull();
  });

  it('se cierra al cerrar sesion y no reaparece al volver a entrar', () => {
    render(shell());
    openAdd();

    screen.rerender(shell(false));
    screen.rerender(shell());

    expect(screen.queryByText('Formulario')).toBeNull();
  });

  it('si la ventana se estrecha, el formulario sigue abierto', () => {
    render(shell());
    openAdd();

    jest.mocked(useIsDesktop).mockReturnValue(false);
    screen.rerender(shell());

    expect(screen.getByText('Formulario')).toBeTruthy();
  });
});
