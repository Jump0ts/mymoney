import { Feather } from '@expo/vector-icons';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { CATEGORY_ICONS } from './categories.constants';
import { IconPicker } from './IconPicker';

const isSelected = (label: string) => screen.getByLabelText(label).props.accessibilityState.selected;

describe('CATEGORY_ICONS', () => {
  it('todos existen en Feather', () => {
    expect(CATEGORY_ICONS.filter(({ icon }) => !(icon in Feather.glyphMap))).toEqual([]);
  });

  it('ni los iconos ni sus nombres se repiten: el lector de pantalla distingue cada uno', () => {
    expect(new Set(CATEGORY_ICONS.map(({ icon }) => icon)).size).toBe(CATEGORY_ICONS.length);
    expect(new Set(CATEGORY_ICONS.map(({ label }) => label)).size).toBe(CATEGORY_ICONS.length);
  });
});

describe('IconPicker', () => {
  it('es un grupo de opciones con nombre y marca la elegida', () => {
    render(<IconPicker value="home" onChange={jest.fn()} />);

    expect(screen.getAllByRole('radio')).toHaveLength(CATEGORY_ICONS.length);
    expect(isSelected('Casa')).toBe(true);
    expect(isSelected('Etiqueta')).toBe(false);
  });

  it('avisa con el icono pulsado', () => {
    const onChange = jest.fn();
    render(<IconPicker value="tag" onChange={onChange} />);

    fireEvent.press(screen.getByLabelText('Café'));

    expect(onChange).toHaveBeenCalledWith('coffee');
  });

  it('con el "car" antiguo sale elegido Transporte', () => {
    render(<IconPicker value="car" onChange={jest.fn()} />);

    expect(isSelected('Transporte')).toBe(true);
  });

  it('un icono guardado que no esta en la lista aparece como el actual', () => {
    render(<IconPicker value="umbrella" onChange={jest.fn()} />);

    expect(isSelected('Icono actual')).toBe(true);
    expect(screen.getAllByRole('radio')).toHaveLength(CATEGORY_ICONS.length + 1);
  });
});
