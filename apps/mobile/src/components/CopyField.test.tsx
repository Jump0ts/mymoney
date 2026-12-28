import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { CopyField } from './CopyField';

const writeText = jest.fn();

describe('CopyField', () => {
  const { OS } = Platform;
  beforeEach(() => {
    Platform.OS = 'web';
    writeText.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(globalThis.navigator, 'clipboard', { value: { writeText }, configurable: true });
  });
  afterEach(() => {
    Platform.OS = OS;
  });

  it('copia el valor y lo dice', async () => {
    render(<CopyField label="Clave" value="abc" />);
    fireEvent.press(screen.getByLabelText('Copiar clave'));
    expect(await screen.findByText('Copiado')).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith('abc');
  });

  it('si el navegador no deja, tambien lo dice', async () => {
    writeText.mockRejectedValue(new Error('denegado'));
    render(<CopyField label="Clave" value="abc" />);
    fireEvent.press(screen.getByLabelText('Copiar clave'));
    expect(await screen.findByText(/No se pudo copiar/)).toBeTruthy();
  });

  it('en el movil no hay boton: se copia el texto', () => {
    Platform.OS = 'ios';
    render(<CopyField label="Clave" value="abc" />);
    expect(screen.queryByLabelText('Copiar clave')).toBeNull();
    expect(screen.getByLabelText('Clave').props.value).toBe('abc');
  });
});
