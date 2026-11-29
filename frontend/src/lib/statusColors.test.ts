import { describe, expect, it } from 'vitest';
import { beneficiaryStatusColor, volunteerStatusColor } from './statusColors';
import type { BeneficiaryStatus, VolunteerStatus } from '@/types';

describe('statusColors', () => {
  it('uses a distinct colour per beneficiary status', () => {
    const statuses: BeneficiaryStatus[] = ['OBECNY', 'ZMARŁY', 'BYŁY', 'DPS_ZOL'];
    const colors = statuses.map(beneficiaryStatusColor);

    expect(new Set(colors).size).toBe(statuses.length);
    expect(beneficiaryStatusColor('NIEZNANY' as BeneficiaryStatus)).toContain('gray');
  });

  it('uses a distinct colour per volunteer status', () => {
    const statuses: VolunteerStatus[] = ['Nowy', 'Aktywny', 'Były'];
    const colors = statuses.map(volunteerStatusColor);

    expect(new Set(colors).size).toBe(statuses.length);
  });
});
