import { describe, expect, it } from 'vitest';
import { GROUP_TABLE_HEADERS } from './groupTableColumns';

describe('GROUP_TABLE_HEADERS', () => {
  it('GROUP_TABLE_HEADERS lists columns in required order', () => {
    expect(GROUP_TABLE_HEADERS).toEqual(['Podopieczny', 'Bieżące informacje', 'Wolontariusz', 'Informacje o wolontariuszu']);
    expect(GROUP_TABLE_HEADERS).toHaveLength(4);
  });
});
