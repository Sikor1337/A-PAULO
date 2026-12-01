import {
  Navigate,
  Route,
} from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import BeneficiariesPage from './pages/BeneficiariesPage';
import BOCardsPage from './pages/BOCardsPage';
import VolunteersPage from './pages/VolunteersPage';
import GroupsPage from './pages/GroupsPage';
import DepartmentsPage from './pages/DepartmentsPage';
import BugReportsPage from './pages/BugReportsPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import CalendarPage from './pages/CalendarPage';
import CalendarEventFormPage from './pages/CalendarEventFormPage';
import RecruitmentLayout from './pages/recruitment/RecruitmentLayout';
import RecruitmentFormBuilderPage from './pages/recruitment/RecruitmentFormBuilderPage';
import RecruitmentCandidatesPage from './pages/recruitment/RecruitmentCandidatesPage';
import RecruitmentEntryPage from './pages/recruitment/RecruitmentEntryPage';
import RecruitmentAccessRequiredPage from './pages/recruitment/RecruitmentAccessRequiredPage';
import BeneficiaryApplicationPage from './pages/recruitment/BeneficiaryApplicationPage';
import BeneficiaryRecruitmentEditorPage from './pages/recruitment/BeneficiaryRecruitmentEditorPage';
import BeneficiaryRecruitmentResponsesPage from './pages/recruitment/BeneficiaryRecruitmentResponsesPage';

const operationalPermissions = [
  'CAN_VIEW_VOLUNTEERS',
  'CAN_VIEW_BENEFICIARIES',
  'CAN_VIEW_PI_GROUPS',
  'CAN_VIEW_ATTACHMENTS',
  'CAN_VIEW_RECRUITMENT',
  'CAN_VIEW_EVENTS',
  'CAN_VIEW_USERS',
  'CAN_VIEW_SECURITY',
] as const;

export const buildRoutes = () => (
  <Route element={<AppLayout />}>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/recrutation/:token" element={<RecruitmentEntryPage />} />
    <Route path="/beneficiary-application/:token" element={<BeneficiaryApplicationPage />} />
    <Route element={<ProtectedRoute allowedStatuses={['new_volunteer']} />}>
      <Route path="/recruitment-required" element={<RecruitmentAccessRequiredPage />} />
    </Route>

    <Route element={<ProtectedRoute allowedStatuses={['regular', 'admin']} />}>
      <Route element={<ProtectedRoute requiredAnyPermission={[...operationalPermissions]} />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>
      <Route element={<ProtectedRoute requiredPermission="CAN_VIEW_BENEFICIARIES" />}>
        <Route path="/beneficiaries" element={<BeneficiariesPage />} />
      </Route>
      <Route element={<ProtectedRoute requiredPermission="CAN_VIEW_ATTACHMENTS" />}>
        <Route path="/bo-cards" element={<BOCardsPage />} />
      </Route>
      <Route element={<ProtectedRoute requiredPermission="CAN_VIEW_VOLUNTEERS" />}>
        <Route path="/volunteers" element={<VolunteersPage />} />
      </Route>
      <Route element={<ProtectedRoute requiredPermission="CAN_VIEW_PI_GROUPS" />}>
        <Route path="/groups" element={<GroupsPage />} />
      </Route>
      <Route element={<ProtectedRoute requiredPermission="CAN_VIEW_DEPARTMENTS" />}>
        <Route path="/departments" element={<DepartmentsPage />} />
      </Route>
      <Route element={<ProtectedRoute requiredPermission="CAN_VIEW_TASKS" />}>
      </Route>
      <Route element={<ProtectedRoute requiredPermission="CAN_VIEW_EVENTS" />}>
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/pap-calendar" element={<Navigate to="/calendar" replace />} />
        <Route path="/events" element={<Navigate to="/calendar" replace />} />
        <Route element={<ProtectedRoute requiredPermission="CAN_MANAGE_EVENTS" />}>
          <Route path="/calendar/events/new" element={<CalendarEventFormPage />} />
          <Route path="/calendar/events/:id/edit" element={<CalendarEventFormPage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
      <Route element={<ProtectedRoute requiredPermission="CAN_SUBMIT_BUG_REPORTS" />}>
        <Route path="/bug-reports" element={<BugReportsPage />} />
      </Route>
      <Route element={<ProtectedRoute requiredAnyPermission={['CAN_VIEW_USERS', 'CAN_VIEW_SECURITY']} />}>
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route element={<ProtectedRoute requiredPermission="CAN_VIEW_RECRUITMENT" />}>
        <Route path="/recruitment" element={<RecruitmentLayout />}>
          <Route index element={<Navigate to="candidates" replace />} />
          <Route path="candidates" element={<RecruitmentCandidatesPage />} />
          <Route path="surveys/recruitment/editor" element={<RecruitmentFormBuilderPage />} />
          <Route path="surveys/recruitment/responses" element={<Navigate to="/recruitment/candidates" replace />} />
          <Route path="surveys/beneficiary/editor" element={<BeneficiaryRecruitmentEditorPage />} />
          <Route path="surveys/beneficiary/responses" element={<BeneficiaryRecruitmentResponsesPage />} />
          <Route path="onboarding" element={<Navigate to="/recruitment/candidates" replace />} />
          {/* Back-compat redirects for old bookmarks. */}
          <Route path="form" element={<Navigate to="/recruitment/surveys/recruitment/editor" replace />} />
          <Route path="responses" element={<Navigate to="/recruitment/candidates" replace />} />
        </Route>
      </Route>
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Route>
);
