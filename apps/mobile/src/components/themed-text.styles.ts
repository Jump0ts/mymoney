import { StyleSheet } from 'react-native';
import { Fonts, FontFamily, TABULAR_NUMS } from '@/constants/theme';

// El peso va en la familia (ver FontFamily), nunca en fontWeight.
export const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FontFamily.medium,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FontFamily.semibold,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: FontFamily.medium,
  },
  // El texto grande se aprieta (tracking negativo, cerca de -0,02 em) y lleva el interlineado justo: letras demasiado
  // separadas se leen sueltas cuanto mas grandes son. El texto pequeno no se toca. Son las cifras protagonistas:
  // numeros tabulares para que no bailen al cambiar.
  title: {
    fontSize: 48,
    fontFamily: FontFamily.semibold,
    lineHeight: 52,
    letterSpacing: -0.96,
    ...TABULAR_NUMS,
  },
  subtitle: {
    fontSize: 32,
    lineHeight: 38,
    fontFamily: FontFamily.semibold,
    letterSpacing: -0.64,
    ...TABULAR_NUMS,
  },
  link: {
    lineHeight: 30,
    fontSize: 14,
    fontFamily: FontFamily.medium,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: 14,
    fontFamily: FontFamily.medium,
  },
  code: {
    fontFamily: Fonts.mono,
    fontSize: 12,
  },
});
