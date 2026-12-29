import { useState } from 'react';

import { FormSheet } from '@/components/FormSheet';
import { ThemedText } from '@/components/themed-text';
import { errorMessage } from '@/lib/api';
import { confirmHaptic } from '@/lib/haptics';
import { confirmAsync } from '@/utils/alert';
import { AccountForm } from './AccountForm';
import type { Account, AccountInput } from './accounts.types';
import { isBankAccount } from './accounts.utils';
import { useAccounts, useDeleteAccount, useSaveAccount } from './useAccounts';

interface EditAccountProps {
  // La cuenta o el apartado que se edita; sin el, se crea.
  id?: string;
  // Al crear un apartado, su cuenta.
  parentId?: string;
  // Al crear, que sea una tarjeta de credito.
  card?: string;
  onDone: () => void;
}

export const EditAccount = ({ id, parentId, card, onDone }: EditAccountProps) => {
  const { data, isLoading } = useAccounts();
  const save = useSaveAccount();
  const remove = useDeleteAccount();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const find = (wanted?: string | null) => data?.accounts.find((candidate) => candidate.id === wanted);
  // Lo editado se busca una sola vez: al borrarlo, la lista se refresca y ya no estaria antes de cerrar la hoja.
  const [account, setAccount] = useState(find(id));
  const found = find(id);
  if (id && !account && found) setAccount(found);

  const wantedParent = account?.parentId ?? parentId;
  const [parent, setParent] = useState(find(wantedParent));
  const foundParent = find(wantedParent);
  if (wantedParent && !parent && foundParent) setParent(foundParent);

  const isCard = account ? Boolean(account.card) : card !== undefined;
  const payers = data?.accounts.filter(isBankAccount) ?? [];

  if ((id && !account) || (wantedParent && !parent) || (isCard && !id && payers.length === 0)) {
    return <FormSheet>{!isLoading && <ThemedText>No encontramos esa cuenta.</ThemedText>}</FormSheet>;
  }

  const onError = (err: Error) => setSubmitError(errorMessage(err));

  const handleSubmit = (input: AccountInput) => {
    setSubmitError(null);
    save.mutate(
      { id, ...input },
      {
        onSuccess: () => {
          confirmHaptic();
          onDone();
        },
        onError,
      },
    );
  };

  const handleDelete = async (target: Account) => {
    const confirmed = await confirmAsync({
      title: parent ? 'Borrar apartado' : isCard ? 'Borrar tarjeta' : 'Borrar cuenta',
      message: parent
        ? `El dinero de "${target.name}" vuelve a lo disponible en ${parent.name}.`
        : isCard
          ? `Se borra "${target.name}" y no se cobrarán más recibos. Tus movimientos se quedan, sin cuenta.`
          : `Se borran "${target.name}" y sus apartados. Tus movimientos se quedan, sin cuenta.`,
      confirmLabel: 'Borrar',
      destructive: true,
    });
    if (confirmed) remove.mutate(target.id, { onSuccess: onDone, onError });
  };

  return (
    <AccountForm
      account={account}
      parent={parent}
      payers={isCard ? payers : undefined}
      isSubmitting={save.isPending || remove.isPending}
      submitError={submitError}
      onSubmit={handleSubmit}
      onDelete={account && (() => void handleDelete(account))}
    />
  );
};
