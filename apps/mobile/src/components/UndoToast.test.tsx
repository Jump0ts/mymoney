import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { UndoToast } from './UndoToast';

describe('UndoToast', () => {
  it('muestra el aviso y deshace al pulsar', () => {
    const onUndo = jest.fn();
    render(<UndoToast message="Movimiento borrado" onUndo={onUndo} />);

    expect(screen.getByText('Movimiento borrado')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Deshacer'));

    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it('anuncia el aviso al lector de pantalla', () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    render(<UndoToast message="Movimiento borrado" onUndo={jest.fn()} />);

    expect(announce).toHaveBeenCalledWith('Movimiento borrado');
  });
});
