import { yupResolver } from '@hookform/resolvers/yup';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { Button } from './Button';
import { FormInput } from './FormInput';

const schema = yup.object({ name: yup.string().required('El nombre es obligatorio') });

const Form = ({ onSubmit }: { onSubmit: (values: { name: string }) => void }) => {
  const { control, handleSubmit } = useForm({ resolver: yupResolver(schema), defaultValues: { name: '' } });
  return (
    <>
      <FormInput control={control} name="name" placeholder="Nombre" />
      <Button label="Guardar" onPress={handleSubmit((values) => onSubmit(values))} />
    </>
  );
};

describe('FormInput', () => {
  it('muestra el error de su campo y, al corregirlo, envia lo escrito', async () => {
    const onSubmit = jest.fn();
    render(<Form onSubmit={onSubmit} />);

    await act(async () => fireEvent.press(screen.getByText('Guardar')));
    expect(screen.getByText('El nombre es obligatorio')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByPlaceholderText('Nombre'), 'Netflix');
    await act(async () => fireEvent.press(screen.getByText('Guardar')));

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Netflix' });
    expect(screen.queryByText('El nombre es obligatorio')).toBeNull();
  });
});
