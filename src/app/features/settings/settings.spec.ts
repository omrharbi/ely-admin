import { describe, expect, it } from 'vitest';
import { backupFileName } from './settings.api';

describe('backupFileName', () => {
  it('stamps the file with the local date and time', () => {
    expect(backupFileName(new Date(2026, 0, 5, 9, 7))).toBe(
      'ely-sauvegarde-2026-01-05-0907.sql.gz',
    );
  });
});
