import { shareAsync } from 'expo-sharing';

import { saveCsv } from './saveCsv';

const mockWrite = jest.fn();
const mockCreate = jest.fn();
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache' },
  File: jest.fn((folder: string, name: string) => ({
    uri: `file:///${folder}/${name}`,
    create: mockCreate,
    write: mockWrite,
  })),
}));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));

it('en el movil escribe el fichero (pisando el anterior) y abre la hoja de compartir', async () => {
  await saveCsv('mymoney-2026.csv', '\uFEFFdatos');

  expect(mockCreate).toHaveBeenCalledWith({ overwrite: true });
  expect(mockWrite).toHaveBeenCalledWith('\uFEFFdatos');
  expect(shareAsync).toHaveBeenCalledWith(
    'file:///cache/mymoney-2026.csv',
    expect.objectContaining({ mimeType: 'text/csv' }),
  );
});
