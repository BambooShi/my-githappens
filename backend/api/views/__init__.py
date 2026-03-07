"""
Views Package
Exports all ViewSets and views for easier imports.
"""

from .views import RegisterView
from .nurse import DailyQueueEntryViewSet, NurseTodoTaskViewSet
from .patient import PatientProfileViewSet

__all__ = [
    'RegisterView',
    'DailyQueueEntryViewSet',
    'PatientProfileViewSet'
    'NurseTodoTaskViewSet'
]