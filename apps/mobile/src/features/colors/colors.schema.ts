import * as yup from 'yup';
import { normalizeHex } from '@/utils/color';

export const INVALID_COLOR = 'Escribe un color como #1A2B3C';

// El campo de texto del selector de color (vacio lo rechaza `required`, no el formato): #RRGGBB, con o sin #, y tambien la forma corta #RGB.
export const customColorSchema = yup.object({
  hex: yup
    .string()
    .required('Escribe un color')
    .test('valid-hex', INVALID_COLOR, (value) => !value || normalizeHex(value) !== null),
});
