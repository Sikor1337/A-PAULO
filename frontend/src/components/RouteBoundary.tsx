import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import PageShell from '@/components/layout/PageShell';

interface RouteBoundaryProps {
  /** `public`: neutral dark screen without navigation; `app`: shell of the signed-in app. */
  variant: 'public' | 'app';
}

const LOADING_TEXT = 'Ładowanie strony…';

const PublicFallback = () => (
  <div className="flex min-h-dvh items-center justify-center bg-[#1e2330] p-4">
    <p role="status" aria-live="polite" className="text-sm text-white">
      {LOADING_TEXT}
    </p>
  </div>
);

const AppFallback = () => (
  <PageShell>
    <p role="status" aria-live="polite" className="p-6 text-sm text-gray-700">
      {LOADING_TEXT}
    </p>
  </PageShell>
);

/** Suspense boundary for lazily loaded route components. */
const RouteBoundary = ({ variant }: RouteBoundaryProps) => (
  <Suspense fallback={variant === 'public' ? <PublicFallback /> : <AppFallback />}>
    <Outlet />
  </Suspense>
);

export default RouteBoundary;
