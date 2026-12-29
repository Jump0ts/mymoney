import { yupResolver } from '@hookform/resolvers/yup';
import { useForm } from 'react-hook-form';

import { FormInput } from '@/components/FormInput';
import { EMAIL_INPUT_PROPS } from '@/features/auth/auth.constants';
import { loginSchema, type LoginFormValues } from '@/features/auth/auth.schema';
import { AuthForm } from '@/features/auth/AuthForm';
import { useLogin } from '@/features/auth/useAuthApi';

const LoginScreen = () => {
  const login = useLogin();
  const { control, handleSubmit } = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  return (
    <AuthForm
      title="MyMoney"
      subtitle="Entra con tu cuenta"
      error={login.error}
      submitLabel="Entrar"
      isSubmitting={login.isPending}
      onSubmit={handleSubmit((values) => login.mutate(values))}
      link={{ href: '/register', label: '¿Primera vez? Crea tu cuenta' }}>
      <FormInput control={control} name="email" {...EMAIL_INPUT_PROPS} />
      <FormInput
        control={control}
        name="password"
        placeholder="Contraseña"
        secureTextEntry
        textContentType="password"
        autoComplete="password"
      />
    </AuthForm>
  );
};

export default LoginScreen;
