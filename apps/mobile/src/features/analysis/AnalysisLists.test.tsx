import { render, screen } from '@testing-library/react-native';

import { RisingCategories } from './RisingCategories';
import { WeekdayBars } from './WeekdayBars';

it('RisingCategories dice cuanto sube cada una y marca la que no tenia gasto', () => {
  const base = { color: '#3E7A1E' };
  render(
    <RisingCategories
      rising={[
        { ...base, categoryId: 'a', categoryName: 'Ocio', total: 90, average: 60 },
        { ...base, categoryId: 'b', categoryName: 'Regalos', total: 20, average: 0 },
      ]}
    />,
  );

  expect(screen.getByLabelText(/^Ocio: \+30,00.€, \+50 %\. 90,00.€ · media 60,00.€$/)).toBeTruthy();
  expect(screen.getByLabelText(/^Regalos: \+20,00.€, nuevo\. 20,00.€ · antes sin gasto$/)).toBeTruthy();
});

it('WeekdayBars dice que dia se gasta mas', () => {
  render(
    <WeekdayBars
      weekdays={[
        { weekday: 1, average: 10 },
        { weekday: 6, average: 40 },
      ]}
    />,
  );

  expect(screen.getByLabelText(/^Sábado: 40,00.€ de media, el día que más gastas$/)).toBeTruthy();
  expect(screen.getByLabelText(/^Lunes: 10,00.€ de media$/)).toBeTruthy();
});
