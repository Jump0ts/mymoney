import { router } from 'expo-router';

import { isDesktopWidth } from '@/hooks/useIsDesktop';
import { openForm, useSidePanelStore } from './sidePanel.store';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/hooks/useIsDesktop', () => ({ isDesktopWidth: jest.fn() }));

const add = { pathname: '/add-transaction' } as const;
const edit = (id: string) => ({ pathname: '/edit-transaction/[id]', params: { id } }) as const;

describe('openForm', () => {
  beforeEach(() => {
    jest.mocked(router.push).mockClear();
    useSidePanelStore.setState({ form: null, openedCount: 0 });
  });

  it('en el movil abre la pantalla de siempre', () => {
    jest.mocked(isDesktopWidth).mockReturnValue(false);

    openForm(edit('t1'));

    expect(router.push).toHaveBeenCalledWith(edit('t1'));
    expect(useSidePanelStore.getState().form).toBeNull();
  });

  describe('en escritorio', () => {
    beforeEach(() => jest.mocked(isDesktopWidth).mockReturnValue(true));

    it('abre el panel sin cambiar de pantalla', () => {
      openForm(add);

      expect(useSidePanelStore.getState().form).toEqual(add);
      expect(router.push).not.toHaveBeenCalled();
    });

    it('otro formulario empieza de cero', () => {
      openForm(edit('t1'));
      openForm(edit('t2'));

      expect(useSidePanelStore.getState()).toMatchObject({ form: edit('t2'), openedCount: 2 });
    });

    it('volver a pedir el mismo no borra lo que se ha escrito', () => {
      openForm(add);
      openForm({ ...add });

      expect(useSidePanelStore.getState().openedCount).toBe(1);
    });

    it('despues de cerrarlo se puede volver a abrir', () => {
      openForm(add);
      useSidePanelStore.getState().close();
      openForm(add);

      expect(useSidePanelStore.getState()).toMatchObject({ form: add, openedCount: 2 });
    });
  });
});
