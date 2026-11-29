import { describe, expect, it } from 'vitest';
import { beneficiaryDetailFields } from './beneficiaryDetail';
import type { Beneficiary } from '@/types';

const base = { id: 7, address: 'ul. A', current_info: 'Pilnuje leków' } as Beneficiary;

describe('beneficiaryDetailFields', () => {
  it('beneficiaryDetailFields shows id and current info', () => {
    const fields = beneficiaryDetailFields(base);

    expect(fields.find((field) => field.label === 'Nr')?.value).toBe('7');
    expect(fields.find((field) => field.label === 'Bieżące informacje')?.value).toBe('Pilnuje leków');
    expect(fields.some((field) => field.label === 'Historia')).toBe(false);
  });

  it('keeps the current info field when it is empty', () => {
    const fields = beneficiaryDetailFields({ ...base, current_info: '' });

    expect(fields.some((field) => field.label === 'Bieżące informacje')).toBe(true);
  });
});
