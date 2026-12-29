import { yupResolver } from '@hookform/resolvers/yup';
import { useForm } from 'react-hook-form';

import { FormInput } from '@/components/FormInput';
import { EMAIL_INPUT_PROPS } from '@/features/auth/auth.constants';
import { registerSchema, type RegisterFormValues } from '@/features/auth/auth.schema';
import { AuthForm } from '@/features/auth/AuthForm';
import { useRegister } from '@/features/auth/useAuthApi';

const RegisterScreen = () => {
  const register = useRegister();
  const { control, handleSubmit } = useForm<RegisterFormValues>({
    resolver: yupResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  return (
    <AuthForm
      title="Crea tu cuenta"
      subtitle="Tus datos son privados: solo tú puedes verlos"
      error={register.error}
      submitLabel="Crear cuenta"
      isSubmitting={register.isPending}
      onSubmit={handleSubmit((values) => register.mutate(values))}
      link={{ href: '/login', label: 'Ya tengo cuenta' }}>
      <FormInput control={control} name="name" placeholder="Tu nombre" textContentType="name" autoComplete="name" />
      <FormInput control={control} name="email" {...EMAIL_INPUT_PROPS} />
      <FormInput
        control={control}
        name="password"
        placeholder="Contraseña"
        secureTextEntry
        textContentType="newPassword"
        autoComplete="password-new"
      />
    </AuthForm>
  );
};

export default RegisterScreen;
