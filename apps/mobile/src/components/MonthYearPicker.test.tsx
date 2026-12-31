import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { FadeInLeft, FadeInRight, FadeOutLeft, FadeOutRight } from 'react-native-reanimated';
import { MonthYearPicker } from './MonthYearPicker';
import { EASE_OUT } from '@/constants/motion';
import { addMonths, getCurrentYearMonth } from '@/utils/date';

describe('MonthYearPicker', () => {
  it('muestra el mes y el año formateados', () => {
    render(<MonthYearPicker year={2026} month={6} onChange={jest.fn()} />);

    expect(screen.getByText('Junio de 2026')).toBeTruthy();
  });

  it('las fechas del mes estan dentro del boton: al pulsarlo encoge lo que se ve', () => {
    const onDetailPress = jest.fn();
    render(<MonthYearPicker year={2027} month={1} onChange={jest.fn()} detail="28 dic – 31 ene" onDetailPress={onDetailPress} />);

    const button = screen.getByTestId('month-picker-detail');
    expect(within(button).getByText('Enero de 2027')).toBeTruthy();
    expect(within(button).getByText('28 dic – 31 ene')).toBeTruthy();
    fireEvent.press(button);
    expect(onDetailPress).toHaveBeenCalledTimes(1);
  });

  it('llama a onChange con el mes anterior al pulsar la flecha izquierda', () => {
    const onChange = jest.fn();
    render(<MonthYearPicker year={2026} month={6} onChange={onChange} />);

    fireEvent.press(screen.getByTestId('month-picker-prev'));

    expect(onChange).toHaveBeenCalledWith(2026, 5);
  });

  it('retrocede de año al pulsar atras estando en enero', () => {
    const onChange = jest.fn();
    render(<MonthYearPicker year={2026} month={1} onChange={onChange} />);

    fireEvent.press(screen.getByTestId('month-picker-prev'));

    expect(onChange).toHaveBeenCalledWith(2025, 12);
  });

  it('avanza de año al pulsar siguiente estando en diciembre', () => {
    const past = getCurrentYearMonth();
    const onChange = jest.fn();
    // Nos situamos en diciembre de un año ya pasado para que "siguiente" no este deshabilitado.
    render(<MonthYearPicker year={past.year - 1} month={12} onChange={onChange} />);

    fireEvent.press(screen.getByTestId('month-picker-next'));

    expect(onChange).toHaveBeenCalledWith(past.year, 1);
  });

  it('deshabilita la flecha de siguiente mes al llegar al mes actual', () => {
    const current = getCurrentYearMonth();
    const onChange = jest.fn();
    render(<MonthYearPicker year={current.year} month={current.month} onChange={onChange} />);

    fireEvent.press(screen.getByTestId('month-picker-next'));

    expect(onChange).not.toHaveBeenCalled();
  });

  describe('con meses por delante (maxMonthsAhead)', () => {
    it('permite avanzar mas alla del mes actual hasta el limite', () => {
      const onChange = jest.fn();
      const current = getCurrentYearMonth();
      render(<MonthYearPicker year={current.year} month={current.month} onChange={onChange} maxMonthsAhead={3} />);

      fireEvent.press(screen.getByTestId('month-picker-next'));

      const next = addMonths(current, 1);
      expect(onChange).toHaveBeenCalledWith(next.year, next.month);
    });

    it('deshabilita siguiente al llegar al ultimo mes permitido', () => {
      const onChange = jest.fn();
      const last = addMonths(getCurrentYearMonth(), 3);
      render(<MonthYearPicker year={last.year} month={last.month} onChange={onChange} maxMonthsAhead={3} />);

      fireEvent.press(screen.getByTestId('month-picker-next'));

      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByLabelText('Mes siguiente').props.accessibilityState).toMatchObject({ disabled: true });
    });

    it('sigue habilitado un mes antes del limite', () => {
      const penultimate = addMonths(getCurrentYearMonth(), 2);
      render(<MonthYearPicker year={penultimate.year} month={penultimate.month} onChange={jest.fn()} maxMonthsAhead={3} />);

      expect(screen.getByLabelText('Mes siguiente').props.accessibilityState).toMatchObject({ disabled: false });
    });

    it('cruza el cambio de año hacia delante', () => {
      const onChange = jest.fn();
      render(<MonthYearPicker year={2026} month={12} onChange={onChange} maxMonthsAhead={600} />);

      fireEvent.press(screen.getByTestId('month-picker-next'));

      expect(onChange).toHaveBeenCalledWith(2027, 1);
    });
  });

  it('adapta la altura de la etiqueta al tamano de letra del sistema, con tope', () => {
    const original = Dimensions.get('window');
    const heightAt = (fontScale: number) => {
      Dimensions.set({ window: { ...original, fontScale } });
      const { unmount } = render(<MonthYearPicker year={2026} month={6} onChange={jest.fn()} />);
      const wrap = screen.getByTestId('month-year-label-wrap');
      const height = StyleSheet.flatten(wrap.props.style).height;
      unmount();
      return height;
    };

    try {
      expect(heightAt(1)).toBe(20);
      expect(heightAt(1.15)).toBe(23);
      // Por encima del tope (1.3) la etiqueta deja de crecer.
      expect(heightAt(2)).toBe(26);
    } finally {
      Dimensions.set({ window: original });
    }
  });

  it('tiene accessibilityLabel en las flechas para lectores de pantalla', () => {
    render(<MonthYearPicker year={2026} month={6} onChange={jest.fn()} />);

    expect(screen.getByLabelText('Mes anterior')).toBeTruthy();
    expect(screen.getByLabelText('Mes siguiente')).toBeTruthy();
  });

  it('la entrada y la salida del label usan la curva de salida, no la lineal por defecto', () => {
    render(<MonthYearPicker year={2026} month={6} onChange={jest.fn()} />);

    const label = screen.getByTestId('month-year-label');
    expect(label.props.entering.easingV).toBe(EASE_OUT);
    expect(label.props.exiting.easingV).toBe(EASE_OUT);
  });

  // Entra por el lado hacia el que se navega y sale por el contrario: al avanzar, de derecha a izquierda.
  it.each([
    ['avanzar', [[2026, 6], [2026, 7]], 'avanza'],
    ['retroceder', [[2026, 6], [2026, 5]], 'retrocede'],
    ['volver a pintar el mismo mes tras retroceder', [[2026, 6], [2026, 5], [2026, 5]], 'retrocede'],
    ['retroceder y luego avanzar', [[2026, 6], [2026, 5], [2026, 6]], 'avanza'],
    ['cruzar de enero a diciembre del año anterior', [[2026, 1], [2025, 12]], 'retrocede'],
  ])('direccion del label al %s', (_name, months, direction) => {
    // Un onChange nuevo en cada paso obliga a volver a pintar aunque el mes no cambie.
    const picker = ([year, month]: number[]) => <MonthYearPicker year={year} month={month} onChange={jest.fn()} />;
    const { rerender } = render(picker(months[0]));
    for (const month of months.slice(1)) rerender(picker(month));

    const { entering, exiting } = screen.getByTestId('month-year-label').props;
    const [enter, exit] = direction === 'avanza' ? [FadeInRight, FadeOutLeft] : [FadeInLeft, FadeOutRight];
    expect(entering.constructor).toBe(enter.duration(200).constructor);
    expect(exiting.constructor).toBe(exit.duration(200).constructor);
  });
});
