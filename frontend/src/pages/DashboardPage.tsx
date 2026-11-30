import { Link } from 'react-router-dom';
import PageHeader from '@/components/layout/PageHeader';
import PageShell from '@/components/layout/PageShell';
import { NavIcon } from '@/components/icons/NavIcons';
import type { NavIconName } from '@/components/icons/NavIcons';
import { useAuthStore } from '../stores/authStore';
import { useBeneficiaryList } from '@/hooks/useBeneficiaries';
import { useVolunteerList } from '@/hooks/useVolunteers';
import { useGroupList } from '@/hooks/useGroups';

interface StatTileProps {
  to: string;
  label: string;
  value: number;
  icon: NavIconName;
  accent: string;
}

const StatTile = ({ to, label, value, icon, accent }: StatTileProps) => (
  <Link
    to={to}
    className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
  >
    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${accent}`}>
      <NavIcon name={icon} size={24} />
    </span>
    <span className="min-w-0">
      <span className="block text-sm font-medium text-slate-600">{label}</span>
      <span className="block text-3xl font-bold text-slate-900">{value}</span>
    </span>
  </Link>
);

const DashboardPage = () => {
  const { user } = useAuthStore();

  const { data: beneficiaries } = useBeneficiaryList();
  const { data: volunteers } = useVolunteerList();
  const { data: groups } = useGroupList();

  const name = user?.first_name ? user.first_name : user?.email;

  return (
    <PageShell>
      <PageHeader title="Pulpit" description={`Witaj ponownie, ${name ?? ''}`} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile to="/beneficiaries" label="Podopieczni" value={beneficiaries?.length ?? 0} icon="heart" accent="bg-indigo-50 text-indigo-700" />
        <StatTile to="/volunteers" label="Wolontariusze" value={volunteers?.length ?? 0} icon="users" accent="bg-violet-50 text-violet-700" />
        <StatTile to="/groups" label="Grupy" value={groups?.length ?? 0} icon="group" accent="bg-emerald-50 text-emerald-700" />
      </div>
    </PageShell>
  );
};

export default DashboardPage;
