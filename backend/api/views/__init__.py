"""
Views Package
Exports all ViewSets and views for easier imports.
"""

from .views import RegisterView
from .nurse import DailyQueueEntryViewSet, NurseTodoTaskViewSet
from .doctor import DoctorAvailabilityViewSet
from .views import (
    RegisterView,
    get_current_user,
    upload_file,
    PatientDirectoryEntryListCreateView,
    PatientDirectoryEntryRetrieveUpdateView,
    PatientLookupByUsernameView,
)
from .patient import PatientProfileViewSet
from .session import (
    DoctorSessionRecordDetailView,
    DoctorSessionRecordFinalizeView,
    DoctorArchivedSessionListView,
    PatientArchivedSessionListView,
)
from .triage import (
    NurseTriageNoteDetailView,
    NurseTriageNoteFinalizeView,
)
from .staff import DoctorProfileViewSet, NurseProfileViewSet
from .setting import UserSettingsView

__all__ = [
    'RegisterView',
    'get_current_user',
    'upload_file',
    'PatientDirectoryEntryListCreateView',
    'PatientDirectoryEntryRetrieveUpdateView',
    'PatientLookupByUsernameView',
    'DailyQueueEntryViewSet',
    'PatientProfileViewSet',
    'NurseTodoTaskViewSet',
    'DoctorAvailabilityViewSet',
    'DoctorProfileViewSet',
    'NurseProfileViewSet',
    'DoctorSessionRecordDetailView',
    'DoctorSessionRecordFinalizeView',
    'DoctorArchivedSessionListView',
    'UserSettingsView',
    'NurseTriageNoteDetailView',
    'NurseTriageNoteFinalizeView',
    'PatientArchivedSessionListView',
]