import type { BeneficiaryStatus, VolunteerStatus } from '@/types';

const BENEFICIARY_STATUS_COLORS: Record<BeneficiaryStatus, string> = {
  OBECNY: 'bg-green-100 text-green-700',
  ZMARŁY: 'bg-gray-200 text-gray-600',
  BYŁY: 'bg-red-100 text-red-700',
  DPS_ZOL: 'bg-yellow-100 text-yellow-700',
};

const VOLUNTEER_STATUS_COLORS: Record<VolunteerStatus, string> = {
  Nowy: 'bg-blue-100 text-blue-700',
  Aktywny: 'bg-green-100 text-green-700',
  Były: 'bg-red-100 text-red-700',
};

const FALLBACK_COLOR = 'bg-gray-100 text-gray-600';

export const beneficiaryStatusColor = (status: BeneficiaryStatus): string =>
  BENEFICIARY_STATUS_COLORS[status] ?? FALLBACK_COLOR;

export const volunteerStatusColor = (status: VolunteerStatus): string =>
  VOLUNTEER_STATUS_COLORS[status] ?? FALLBACK_COLOR;
