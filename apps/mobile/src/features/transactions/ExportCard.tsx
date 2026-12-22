import { useState } from 'react';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { ApiError } from '@/lib/api';
import { notify } from '@/utils/alert';
import type { YearMonth } from '@/utils/date';
import { formatMonthYearLabel } from '@/utils/format';
import { useExportTransactions } from './useTransactions';
import { styles } from './ExportCard.styles';

// Exportar los movimientos del mes que se esta viendo, o de su año, a un CSV.
export const ExportCard = ({ year, month }: YearMonth) => {
  const [period, setPeriod] = useState<'month' | 'year'>('month');
  const exportTransactions = useExportTransactions();

  const handleExport = () =>
    exportTransactions.mutate(period === 'month' ? { year, month } : { year }, {
      onSuccess: (count) => {
        if (count === 0) notify('Nada que exportar', 'No hay movimientos en ese periodo.');
      },
      onError: (err) => notify('No se pudo exportar', err instanceof ApiError ? err.message : 'Error inesperado'),
    });

  return (
    <Card style={styles.card}>
      <ThemedText type="smallBold" accessibilityRole="header">
        Exportar movimientos
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Un fichero CSV que se abre con Excel, Numbers o Google Sheets.
      </ThemedText>
      <SegmentedControl
        accessibilityLabel="Qué exportar"
        options={[
          // Solo el mes: con el año no cabe en un movil pequeño, y ya esta en la otra opcion.
          { value: 'month', label: formatMonthYearLabel(year, month).split(' ')[0] },
          { value: 'year', label: `Todo ${year}` },
        ]}
        value={period}
        onChange={setPeriod}
      />
      <Button label="Exportar CSV" variant="secondary" loading={exportTransactions.isPending} onPress={handleExport} />
    </Card>
  );
};
