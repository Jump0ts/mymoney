import { ApiError, errorMessage } from './api';

describe('errorMessage', () => {
  it('enseña el mensaje del servidor', () => {
    expect(errorMessage(new ApiError(400, 'Ya existe un grupo con ese nombre'))).toBe('Ya existe un grupo con ese nombre');
  });

  it('si el fallo no viene del servidor no enseña el texto tecnico', () => {
    expect(errorMessage(new TypeError('Failed to fetch'))).toBe('Error inesperado');
    expect(errorMessage(new TypeError('Failed to fetch'), 'No se pudo conectar')).toBe('No se pudo conectar');
  });
});
