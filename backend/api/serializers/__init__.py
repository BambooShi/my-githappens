"""
Serializers Package
Exports all serializers for easier imports throughout the API.

Import examples:
  from api.serializers import DailyQueueEntryListSerializer, DailyQueueEntryCreateSerializer
"""

from .patient import (
    PatientProfileSerializer,
    PatientSearchSerializer
)
from .doctor import (
    DoctorAvailabilityReadSerializer,
    DoctorAvailabilityWriteSerializer
)
from .nurse import (
    PatientTagSerializer,
    DailyQueueEntryCreateSerializer,
    DailyQueueEntryListSerializer,
    DailyQueueEntryAssignSerializer,
    DailyQueueEntryUpdateSerializer,
    AssignmentHistorySerializer,
    NurseTodoTaskSerializer,
)
from .serializers import (
    RegisterSerializer,
    CustomTokenObtainPairSerializer,
    PatientLookupSerializer,
    PatientDirectoryEntrySerializer,
)

__all__ = [
    # Patient serializers
    'PatientProfileSerializer',
    'PatientSearchSerializer',
    # Nurse serializers (includes queue management)
    'NurseTodoTaskSerializer',
    'PatientTagSerializer',
    'DoctorAvailabilityReadSerializer',
    'DoctorAvailabilityWriteSerializer',
    'DailyQueueEntryCreateSerializer',
    'DailyQueueEntryListSerializer',
    'DailyQueueEntryAssignSerializer',
    'DailyQueueEntryUpdateSerializer',
    'AssignmentHistorySerializer',
    'RegisterSerializer',
    'CustomTokenObtainPairSerializer',
    'PatientLookupSerializer',
    'PatientDirectoryEntrySerializer',
]
