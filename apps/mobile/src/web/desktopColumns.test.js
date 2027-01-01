const { StyleSheet } = require('react-native-web');
const createDOMProps = require('react-native-web/dist/cjs/modules/createDOMProps');

const { DESKTOP_STACKED_COLUMNS, DESKTOP_STACKED_ITEM } = require('@/constants/desktop');

// React Native no conoce estas propiedades: se comprueba que react-native-web las deja llegar al CSS.
const inlineStyle = (style) => createDOMProps('div', { style: [StyleSheet.flatten(style)] }).style;

describe('columnas apiladas', () => {
  it('reparte en dos columnas como mucho, de 340 como poco', () => {
    expect(inlineStyle(DESKTOP_STACKED_COLUMNS)).toMatchObject({
      display: 'block',
      columnCount: 2,
      columnWidth: '340px',
    });
  });

  it('no parte una tarjeta entre dos columnas', () => {
    expect(inlineStyle(DESKTOP_STACKED_ITEM)).toMatchObject({ breakInside: 'avoid' });
  });
});
