// En la web se descarga como cualquier fichero.
export const saveCsv = async (fileName: string, csv: string): Promise<void> => {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Se libera en la vuelta siguiente: hacerlo ya puede cancelar la descarga en Safari.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
