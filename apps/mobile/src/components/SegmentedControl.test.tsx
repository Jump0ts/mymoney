import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';

const options: SegmentOption<'A' | 'B' | undefined>[] = [
  { label: 'Todo', value: undefined },
  { label: 'A', value: 'A' },
  { label: 'B', value: 'B' },
];

describe('SegmentedControl', () => {
  it('muestra todas las opciones', () => {
    render(<SegmentedControl options={options} value={undefined} onChange={jest.fn()} />);

    expect(screen.getByText('Todo')).toBeTruthy();
    expect(screen.getByText('A')).toBeTruthy();
    expect(screen.getByText('B')).toBeTruthy();
  });

  it('llama a onChange con el valor de la opcion pulsada', () => {
    const onChange = jest.fn();
    render(<SegmentedControl options={options} value={undefined} onChange={onChange} />);

    fireEvent.press(screen.getByText('B'));

    expect(onChange).toHaveBeenCalledWith('B');
  });

  it('expone el rol y el estado seleccionado a lectores de pantalla', () => {
    render(<SegmentedControl options={options} value="A" onChange={jest.fn()} />);

    const active = screen.getByLabelText('A');
    expect(active.props.accessibilityRole).toBe('radio');
    expect(active.props.accessibilityState).toMatchObject({ selected: true });

    const inactive = screen.getByLabelText('B');
    expect(inactive.props.accessibilityState).toMatchObject({ selected: false });
  });

  it('nombra el grupo de opciones cuando se le da una etiqueta', () => {
    render(<SegmentedControl options={options} value="A" onChange={jest.fn()} accessibilityLabel="Tipo" />);

    expect(screen.getByLabelText('Tipo').props.accessibilityRole).toBe('radiogroup');
  });

  it('la pastilla aparece ya sobre la opcion elegida y se desliza al cambiar', () => {
    jest.useFakeTimers();
    const { rerender } = render(<SegmentedControl options={options} value="A" onChange={jest.fn()} />);
    const measure = (label: string, x: number, width: number) =>
      fireEvent(screen.getByLabelText(label), 'layout', { nativeEvent: { layout: { x, y: 0, width, height: 32 } } });

    measure('A', 40, 60);
    act(() => jest.advanceTimersByTime(20));
    expect(screen.getByTestId('segmented-pill')).toHaveAnimatedStyle({ transform: [{ translateX: 40 }], width: 60 });

    measure('B', 100, 80);
    rerender(<SegmentedControl options={options} value="B" onChange={jest.fn()} />);
    act(() => jest.advanceTimersByTime(1000));
    expect(screen.getByTestId('segmented-pill')).toHaveAnimatedStyle({ transform: [{ translateX: 100 }], width: 80 });
    jest.useRealTimers();
  });

  it('cada opcion puede llevar su testID', () => {
    render(
      <SegmentedControl
        options={[
          { label: 'Gasto', value: 'EXPENSE', testID: 'type-EXPENSE' },
          { label: 'Ingreso', value: 'INCOME', testID: 'type-INCOME' },
        ]}
        value="EXPENSE"
        onChange={jest.fn()}
      />,
    );

    expect(screen.getByTestId('type-EXPENSE')).toBeTruthy();
    expect(screen.getByTestId('type-INCOME')).toBeTruthy();
  });
});
