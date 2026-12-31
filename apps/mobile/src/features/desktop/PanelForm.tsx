import { EditAccount } from '@/features/accounts/EditAccount';
import { TransferForm } from '@/features/accounts/TransferForm';
import { PayEntry } from '@/features/budgets/PayEntry';
import { MonthStartForm } from '@/features/months/MonthStartForm';
import { EditRecurring } from '@/features/recurring/EditRecurring';
import { AddTransaction } from '@/features/transactions/AddTransaction';
import { EditTransaction } from '@/features/transactions/EditTransaction';
import type { FormTarget } from './desktop.types';

export const PanelForm = ({ form, onDone }: { form: FormTarget; onDone: () => void }) => {
  switch (form.pathname) {
    case '/add-transaction':
      return <AddTransaction {...form.params} onDone={onDone} />;
    case '/edit-transaction/[id]':
      return <EditTransaction {...form.params} onDone={onDone} />;
    case '/recurring-form':
      return <EditRecurring {...form.params} onDone={onDone} />;
    case '/account-form':
      return <EditAccount {...form.params} onDone={onDone} />;
    case '/transfer-form':
      return <TransferForm {...form.params} onDone={onDone} />;
    case '/month-start':
      return <MonthStartForm {...form.params} onDone={onDone} />;
    case '/pay-entry':
      return <PayEntry params={form.params} onDone={onDone} />;
  }
};
