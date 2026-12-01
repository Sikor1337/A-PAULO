import { NavLink, Outlet, useLocation } from 'react-router-dom';
import PageHeader from '@/components/layout/PageHeader';
import PageShell from '@/components/layout/PageShell';

const topTabClass = (isActive: boolean) =>
  `min-h-11 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${
    isActive ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-600 hover:text-slate-900'
  }`;

const segmentClass = (isActive: boolean) =>
  `min-h-9 rounded-md px-3 py-1.5 text-sm font-semibold ${
    isActive ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
  }`;

const surveyKinds = [
  { slug: 'recruitment', label: 'Wolontariusze' },
  { slug: 'beneficiary', label: 'Podopieczni' },
] as const;

const RecruitmentLayout = () => {
  const { pathname } = useLocation();
  const inEditors = pathname.startsWith('/recruitment/surveys') && pathname.endsWith('/editor');
  const kind = surveyKinds.find(({ slug }) => pathname.startsWith(`/recruitment/surveys/${slug}`))?.slug ?? 'recruitment';

  return (
    <PageShell>
      <PageHeader title="Rekrutacja" />

      <nav className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200" aria-label="Sekcje rekrutacji">
        <NavLink to="/recruitment/candidates" className={({ isActive }) => topTabClass(isActive)}>Kandydaci</NavLink>
        <NavLink to="/recruitment/surveys/beneficiary/responses" className={({ isActive }) => topTabClass(isActive)}>Zgłoszenia podopiecznych</NavLink>
        <NavLink to="/recruitment/surveys/recruitment/editor" className={() => topTabClass(inEditors)}>Formularze</NavLink>
      </nav>

      {inEditors && (
        <nav className="mb-4 inline-flex gap-0.5 rounded-lg bg-slate-100 p-0.5" aria-label="Rodzaj formularza">
          {surveyKinds.map(({ slug, label }) => (
            <NavLink key={slug} to={`/recruitment/surveys/${slug}/editor`} className={() => segmentClass(kind === slug)}>
              {label}
            </NavLink>
          ))}
        </nav>
      )}
      <Outlet />
    </PageShell>
  );
};

export default RecruitmentLayout;
