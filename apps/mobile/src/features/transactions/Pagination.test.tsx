import { fireEvent, render, screen } from '@testing-library/react-native';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('con una sola pagina no se ve', () => {
    render(<Pagination page={1} totalPages={1} onStep={jest.fn()} />);
    expect(screen.toJSON()).toBeNull();
  });

  it('avanza y retrocede', () => {
    const onStep = jest.fn();
    render(<Pagination page={2} totalPages={3} onStep={onStep} />);

    fireEvent.press(screen.getByLabelText('Página anterior'));
    fireEvent.press(screen.getByLabelText('Página siguiente'));

    expect(onStep.mock.calls).toEqual([[-1], [1]]);
  });

  it.each([
    [1, 'Página anterior'],
    [3, 'Página siguiente'],
  ])('en la pagina %i de 3 no se puede pulsar "%s"', (page, label) => {
    const onStep = jest.fn();
    render(<Pagination page={page} totalPages={3} onStep={onStep} />);

    fireEvent.press(screen.getByLabelText(label));

    expect(onStep).not.toHaveBeenCalled();
  });
});
