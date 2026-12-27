import { Feather } from '@expo/vector-icons';
import { render } from '@testing-library/react-native';

import { CategoryIcon, categoryGlyph } from './CategoryIcon';

let mockScheme: 'light' | 'dark' = 'light';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => mockScheme }));

afterEach(() => {
  mockScheme = 'light';
});

describe('categoryGlyph', () => {
  it('usa el icono de la categoria si existe en Feather', () => {
    expect(categoryGlyph('shopping-cart')).toBe('shopping-cart');
  });

  it('el "car" que guardaron las cuentas antiguas en Transporte se ve como un camion', () => {
    expect(categoryGlyph('car')).toBe('truck');
  });

  it('cae en la etiqueta generica si el nombre no existe', () => {
    expect(categoryGlyph('paw')).toBe('tag');
  });
});

describe('CategoryIcon', () => {
  const glyphColor = (color: string) => {
    const { UNSAFE_getByType, unmount } = render(<CategoryIcon category={{ icon: 'tag', color }} />);
    const painted = UNSAFE_getByType(Feather).props.color;
    unmount();
    return painted;
  };

  it('un color casi negro se aclara en modo oscuro, y un casi blanco se oscurece en modo claro', () => {
    expect(glyphColor('#101010')).toBe('#101010');
    expect(glyphColor('#FFFFF0')).not.toBe('#FFFFF0');

    mockScheme = 'dark';
    expect(glyphColor('#101010')).not.toBe('#101010');
    expect(glyphColor('#FFFFF0')).toBe('#FFFFF0');
  });
});
