import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

// En el movil se abre la hoja de compartir: desde ahi se guarda en Archivos, se manda por correo o se abre en una hoja
// de calculo. Queda en la cache privada de la app, que el sistema limpia.
export const saveCsv = async (fileName: string, csv: string): Promise<void> => {
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  file.write(csv);
  await shareAsync(file.uri, {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
    dialogTitle: 'Exportar movimientos',
  });
};
