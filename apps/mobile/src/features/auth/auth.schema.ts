import * as yup from 'yup';

const credentials = {
  email: yup.string().required('El email es obligatorio').email('Email no válido'),
  password: yup.string().required('La contraseña es obligatoria').min(8, 'Mínimo 8 caracteres'),
};

export const loginSchema = yup.object(credentials);

export type LoginFormValues = yup.InferType<typeof loginSchema>;

export const registerSchema = yup.object({
  name: yup.string().trim().required('El nombre es obligatorio').min(2, 'Mínimo 2 caracteres'),
  ...credentials,
});

export type RegisterFormValues = yup.InferType<typeof registerSchema>;
