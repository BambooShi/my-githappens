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
from .nurse import (
    PatientTagSerializer,
    DoctorAvailabilityReadSerializer,
    DailyQueueEntryCreateSerializer,
    DailyQueueEntryListSerializer,
    DailyQueueEntryAssignSerializer,
    DailyQueueEntryUpdateSerializer,
    AssignmentHistorySerializer,
    NurseTodoTaskSerializer
)

__all__ = [
    # Patient serializers
    'PatientProfileSerializer',
    'PatientSearchSerializer',
    # Nurse serializers (includes queue management)
    'NurseTodoTaskSerializer',
    'PatientTagSerializer',
    'DoctorAvailabilityReadSerializer',
    'DailyQueueEntryCreateSerializer',
    'DailyQueueEntryListSerializer',
    'DailyQueueEntryAssignSerializer',
    'DailyQueueEntryUpdateSerializer',
    'AssignmentHistorySerializer'
]
