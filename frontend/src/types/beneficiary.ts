export type BeneficiaryStatus = 'OBECNY' | 'ZMARŁY' | 'BYŁY' | 'DPS_ZOL';

/** Beneficiary as returned by BeneficiarySerializer (backend/beneficiaries/serializers.py). */
export interface Beneficiary {
  id: number;
  full_name: string;
  address: string;
  phone: string;
  family_phone: string;
  description: string | null;
  group: number | null;
  group_name: string | null;
  group_color: string | null;
  status: BeneficiaryStatus;
  bo_enrolled: boolean;
  current_info: string;
  created_at: string;
  updated_at: string;
}

/** Writable payload for creating/updating a beneficiary. */
export interface BeneficiaryInput {
  full_name: string;
  address: string;
  phone: string;
  family_phone: string;
  description?: string;
  group?: number | null;
  status: BeneficiaryStatus;
  bo_enrolled: boolean;
  current_info?: string;
}

/** Previous value of a free-text information field (GET .../info-history). */
export interface InfoHistoryEntry {
  id: number;
  field: string;
  previous_value: string;
  created_at: string;
  author_display_name: string | null;
}

/** Query of `GET /v1/beneficiaries/page` (server-side paging, search, filters and sort). */
export interface BeneficiaryPageParams {
  skip: number;
  limit: number;
  search?: string;
  group?: number;
  bo_enrolled?: boolean;
  status?: BeneficiaryStatus;
  exclude_status?: BeneficiaryStatus;
  sort_by?: string;
  sort_dir?: 'asc' | 'desc';
}

/** One page of beneficiaries with the total number of matching rows. */
export interface BeneficiaryPage {
  items: Beneficiary[];
  total: number;
  skip: number;
  limit: number;
}
