import { yupResolver } from '@hookform/resolvers/yup';
import { Link } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { FieldError } from '@/components/FieldError';
import { Input } from '@/components/Input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useRegister } from '@/features/auth/useAuthApi';
import { registerSchema, type RegisterFormValues } from '@/features/auth/auth.schema';
import { ApiError } from '@/lib/api';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { styles } from '@/screens/register.styles';

const RegisterScreen = () => {
  const isDesktop = useIsDesktop();
  const register = useRegister();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: yupResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const errorMessage = register.isError
    ? register.error instanceof ApiError
      ? register.error.message
      : 'No se pudo conectar con el servidor'
    : null;

  const onSubmit = (values: RegisterFormValues) => register.mutate(values);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.form, isDesktop && styles.formDesktop]}>
          <ThemedText type="title" accessibilityRole="header" style={styles.title}>
            Crea tu cuenta
          </ThemedText>
          <ThemedText type="default" themeColor="textSecondary" style={styles.subtitle}>
            Tus datos son privados: solo tú puedes verlos
          </ThemedText>

          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <Input
                placeholder="Tu nombre"
                textContentType="name"
                autoComplete="name"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
              />
            )}
          />
          <FieldError message={errors.name?.message} />

          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <Input
                placeholder="Email"
                autoCapitalize="none"
                keyboardType="email-address"
                textContentType="username"
                autoComplete="email"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
              />
            )}
          />
          <FieldError message={errors.email?.message} />

          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <Input
                placeholder="Contraseña"
                secureTextEntry
                textContentType="newPassword"
                autoComplete="password-new"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
              />
            )}
          />
          <FieldError message={errors.password?.message} />

          <FieldError message={errorMessage} />

          <Button label="Crear cuenta" loading={register.isPending} onPress={handleSubmit(onSubmit)} />

          <Link href="/login" style={styles.link}>
            <ThemedText type="link" themeColor="primary">
              Ya tengo cuenta
            </ThemedText>
          </Link>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
};

export default RegisterScreen;
