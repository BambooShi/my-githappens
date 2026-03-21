"""
Models Package
Exports all models for easier imports throughout the API.

Import examples:
  from api.models import CustomUser, DailyQueueEntry, PatientProfile
"""

from .user import CustomUser
from .patient import PatientProfile, DailyQueueEntry, PatientTag
from .nurse import NurseNote, NurseTodoTask
from .assignment import AssignmentHistory, DoctorAvailability
from .models import PatientDirectoryEntry
from .OCRdocs import ScannedDocument

__all__ = [
    'CustomUser',
    'PatientProfile',
    'DailyQueueEntry',
    'PatientTag',
    'NurseNote',
    'NurseTodoTask'
    'AssignmentHistory',
    'DoctorAvailability',
    'PatientDirectoryEntry',
]
