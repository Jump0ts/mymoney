import { View } from 'react-native';

import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/api';
import { confirmAsync, notify } from '@/utils/alert';
import { formatDate, formatMoney } from '@/utils/format';
import type { AccountsData, Transfer } from './accounts.types';
import { fullName } from './accounts.utils';
import { styles } from './AccountCard.styles';
import { useUndoTransfer } from './useAccounts';

export const TransferList = ({ accounts, transfers }: AccountsData) => {
  const theme = useTheme();
  const undo = useUndoTransfer();
  const nameOf = (id: string | null) => {
    const account = accounts.find((candidate) => candidate.id === id);
    return account ? fullName(accounts, account) : 'Cuenta borrada';
  };

  const handleUndo = async ({ id, fromId, toId, amount, line }: Transfer) => {
    const confirmed = await confirmAsync({
      title: 'Deshacer traspaso',
      message: `${formatMoney(amount)} vuelven de ${nameOf(toId)} a ${nameOf(fromId)}.${line ? ` "${line}" vuelve a quedar sin pagar en Presupuesto.` : ''}`,
      confirmLabel: 'Deshacer',
    });
    if (confirmed) undo.mutate(id, { onError: (err) => notify('No se pudo deshacer', errorMessage(err)) });
  };

  return (
    <Card style={styles.card}>
      {transfers.map((transfer, i) => (
        <View key={transfer.id}>
          {i > 0 && <View style={[styles.separator, { backgroundColor: theme.border }]} />}
          <View style={styles.row}>
            <View style={[styles.press]} accessible>
              <View style={styles.info}>
                <ThemedText type="small">
                  De {nameOf(transfer.fromId)} a {nameOf(transfer.toId)}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {formatDate(transfer.createdAt)}
                </ThemedText>
              </View>
              <ThemedText style={styles.amount}>{formatMoney(transfer.amount)}</ThemedText>
            </View>
            <IconButton
              icon="corner-up-left"
              label={`Deshacer el traspaso de ${formatMoney(transfer.amount)} a ${nameOf(transfer.toId)}`}
              // Sin una de sus cuentas, el servidor no lo deshace.
              disabled={undo.isPending || !transfer.fromId || !transfer.toId}
              onPress={() => void handleUndo(transfer)}
            />
          </View>
        </View>
      ))}
    </Card>
  );
};
