import { categoryGlyph } from './CategoryIcon';

describe('categoryGlyph', () => {
  it('usa el icono de la categoria si existe en Feather', () => {
    expect(categoryGlyph('shopping-cart')).toBe('shopping-cart');
  });

  it('cae en la etiqueta generica si el nombre no existe', () => {
    expect(categoryGlyph('car')).toBe('tag');
  });
});
