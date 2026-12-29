import { fireEvent, render, screen } from '@testing-library/react-native';
import { ApiError } from '@/lib/api';
import { AuthForm } from './AuthForm';

jest.mock('expo-router', () => ({ Link: ({ children }: { children: React.ReactNode }) => children }));

const renderForm = (error: Error | null = null) => {
  const onSubmit = jest.fn();
  render(
    <AuthForm
      title="MyMoney"
      subtitle="Entra con tu cuenta"
      error={error}
      submitLabel="Entrar"
      isSubmitting={false}
      onSubmit={onSubmit}
      link={{ href: '/register', label: 'Crea tu cuenta' }}>
      {null}
    </AuthForm>,
  );
  return onSubmit;
};

describe('AuthForm', () => {
  it('envia con el boton', () => {
    const onSubmit = renderForm();
    fireEvent.press(screen.getByText('Entrar'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('distingue un rechazo del servidor de no poder conectar', () => {
    renderForm(new ApiError(401, 'Email o contraseña incorrectos'));
    expect(screen.getByText('Email o contraseña incorrectos')).toBeTruthy();
  });

  it('sin conexion lo dice con palabras claras', () => {
    renderForm(new TypeError('Failed to fetch'));
    expect(screen.getByText('No se pudo conectar con el servidor')).toBeTruthy();
  });
});
