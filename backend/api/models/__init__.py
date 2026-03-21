"""
Models Package
Exports all models for easier imports throughout the API.

Import examples:
  from api.models import CustomUser, DailyQueueEntry, PatientProfile
"""

from .user import CustomUser
from .patient import PatientProfile, DailyQueueEntry, PatientTag, DoctorSessionRecord
from .nurse import NurseNote, NurseTodoTask
from .staff import DoctorProfile, NurseProfile
from .assignment import AssignmentHistory, DoctorAvailability
from .models import PatientDirectoryEntry

__all__ = [
    'CustomUser',
    'PatientProfile',
    'DailyQueueEntry',
    'PatientTag',
    'DoctorSessionRecord',
    'NurseNote',
    'NurseTodoTask',
    'DoctorProfile',
    'NurseProfile',
    'AssignmentHistory',
    'DoctorAvailability',
    'PatientDirectoryEntry',
]
