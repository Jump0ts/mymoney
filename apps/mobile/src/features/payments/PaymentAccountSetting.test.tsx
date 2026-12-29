import { fireEvent, render, screen } from '@testing-library/react-native';

import { PaymentAccountSetting } from './PaymentAccountSetting';

const mockSet = jest.fn();
let mockAccounts: object[] = [];
jest.mock('@/features/accounts/useAccounts', () => ({
  useAccounts: () => ({ data: { accounts: mockAccounts } }),
  useSetPaymentAccount: () => ({ mutate: mockSet, isPending: false }),
}));

const bbva = { id: 'bbva', name: 'BBVA', color: '#2D6CDF', parentId: null, isMain: true, isPayment: false };
const visa = { ...bbva, id: 'visa', name: 'Visa', isMain: false };
const pot = { ...visa, id: 'pot', name: 'Fijos', parentId: 'bbva' };
const isPicked = (name: string) => screen.getByLabelText(name).props.accessibilityState.selected;

describe('PaymentAccountSetting', () => {
  it('con una sola cuenta no aparece', () => {
    mockAccounts = [bbva, pot];
    render(<PaymentAccountSetting />);
    expect(screen.queryByText('Pagos del móvil')).toBeNull();
  });

  it('viene la principal hasta elegir otra, y no ofrece apartados', () => {
    mockAccounts = [bbva, visa, pot];
    const { rerender } = render(<PaymentAccountSetting />);
    expect(isPicked('BBVA')).toBe(true);
    expect(screen.queryByLabelText('Fijos')).toBeNull();
    fireEvent.press(screen.getByLabelText('BBVA'));
    expect(mockSet).not.toHaveBeenCalled();
    fireEvent.press(screen.getByLabelText('Visa'));
    expect(mockSet).toHaveBeenCalledWith('visa', expect.anything());

    mockAccounts = [bbva, { ...visa, isPayment: true }];
    rerender(<PaymentAccountSetting />);
    expect(isPicked('Visa')).toBe(true);
  });
});
