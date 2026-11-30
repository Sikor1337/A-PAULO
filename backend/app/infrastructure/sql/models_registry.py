from app.modules.attachments.models.attachment import Attachment
from app.modules.audit.models import AuditEvent
from app.modules.bug_reports.models.bug_reports import BugReport
from app.modules.calendar.models import CalendarAudit, CalendarEvent, CalendarFeedToken
from app.modules.core_data.models.user import User
from app.modules.departments.models.departments import (
    Department,
    DepartmentInventoryItem,
    DepartmentMember,
    DepartmentTool,
)
from app.modules.pi.models.beneficiary import Beneficiary
from app.modules.pi.models.function import Function
from app.modules.pi.models.group import BeneficiaryAssignment, Group
from app.modules.pi.models.history import InfoHistoryEntry
from app.modules.pi.models.volunteer import Volunteer
from app.modules.recruitment.models import (
    BeneficiaryRecruitmentField,
    BeneficiaryRecruitmentSubmission,
    DepartureField,
    DepartureInterview,
    RecruitmentField,
    RecruitmentOnboardingMeeting,
    RecruitmentSubmission,
)
from app.modules.security.models import Permission, UserGroup
from app.modules.tasks.models import Task, TaskAssignee, TaskChecklistItem

__all__ = [
    "Attachment",
    "AuditEvent",
    "Beneficiary",
    "BeneficiaryAssignment",
    "BeneficiaryRecruitmentField",
    "BeneficiaryRecruitmentSubmission",
    "BugReport",
    "CalendarAudit",
    "CalendarEvent",
    "CalendarFeedToken",
    "Department",
    "DepartmentInventoryItem",
    "DepartmentMember",
    "DepartmentTool",
    "DepartureField",
    "DepartureInterview",
    "Function",
    "Group",
    "InfoHistoryEntry",
    "Permission",
    "RecruitmentField",
    "RecruitmentOnboardingMeeting",
    "RecruitmentSubmission",
    "Task",
    "TaskAssignee",
    "TaskChecklistItem",
    "User",
    "UserGroup",
    "Volunteer",
]
