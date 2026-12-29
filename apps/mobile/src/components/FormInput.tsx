import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import type { TextInputProps } from 'react-native';

import { FieldError } from './FieldError';
import { Input } from './Input';

interface FormInputProps<T extends FieldValues> extends Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur'> {
  control: Control<T>;
  name: FieldPath<T>;
}

// Campo de texto conectado a React Hook Form, con su error debajo.
export const FormInput = <T extends FieldValues>({ control, name, ...props }: FormInputProps<T>) => (
  <Controller
    control={control}
    name={name}
    render={({ field, fieldState }) => (
      <>
        <Input value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} {...props} />
        <FieldError message={fieldState.error?.message} />
      </>
    )}
  />
);
