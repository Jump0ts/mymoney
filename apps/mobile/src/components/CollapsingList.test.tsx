import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { CONTENT_FADE_IN, Duration } from '@/constants/motion';
import { CollapsingList } from './CollapsingList';

const list = (...ids: string[]) => (
  <CollapsingList items={ids.map((id) => ({ id }))} renderItem={({ id }) => <Text testID="row">{id}</Text>} />
);
const shown = () => screen.queryAllByTestId('row', { includeHiddenElements: true }).map((row) => row.props.children);
const finish = () => act(() => jest.advanceTimersByTime(Duration.reflow));

describe('CollapsingList', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('la que se quita sigue en su sitio mientras se va, sin que se pueda usar', () => {
    const { rerender } = render(list('a', 'b', 'c'));
    rerender(list('a', 'c'));
    expect(shown()).toEqual(['a', 'b', 'c']);
    expect(screen.getAllByTestId('row')).toHaveLength(2);
    finish();
    expect(shown()).toEqual(['a', 'c']);
  });

  it('si vuelve antes de irse del todo (no se pudo borrar), se queda', () => {
    const { rerender } = render(list('a', 'b'));
    rerender(list('b'));
    rerender(list('a', 'b'));
    finish();
    expect(shown()).toEqual(['a', 'b']);
    expect(screen.getAllByTestId('row')).toHaveLength(2);
  });

  it('el contenido entra con un fundido', () => {
    render(list('a'));
    expect(screen.getByTestId('row').parent?.parent?.parent?.props.entering).toBe(CONTENT_FADE_IN);
  });

  it('las nuevas entran al momento y, sin ninguna, no pinta nada', () => {
    const { rerender } = render(list('a'));
    rerender(list('b', 'a'));
    expect(shown()).toEqual(['b', 'a']);
    rerender(list());
    finish();
    expect(screen.toJSON()).toBeNull();
  });
});
