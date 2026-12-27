import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { FieldError } from '@/components/FieldError';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { errorMessage } from '@/lib/api';
import { styles } from './AuthForm.styles';

interface AuthFormProps {
  title: string;
  subtitle: string;
  // Los campos.
  children: ReactNode;
  error: Error | null;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: () => void;
  link: { href: Href; label: string };
}

// Lo comun a entrar y a crear la cuenta: titulo, campos, error del servidor, boton y enlace a la otra pantalla.
export const AuthForm = ({ title, subtitle, children, error, submitLabel, isSubmitting, onSubmit, link }: AuthFormProps) => {
  const isDesktop = useIsDesktop();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.form, isDesktop && styles.formDesktop]}>
          <ThemedText type="title" accessibilityRole="header" style={styles.title}>
            {title}
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.subtitle}>
            {subtitle}
          </ThemedText>

          {children}

          <FieldError message={error && errorMessage(error, 'No se pudo conectar con el servidor')} />

          <Button label={submitLabel} loading={isSubmitting} onPress={onSubmit} />

          <Link href={link.href} style={styles.link}>
            <ThemedText type="link" themeColor="primary">
              {link.label}
            </ThemedText>
          </Link>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
};
