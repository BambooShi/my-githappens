"""
Models Package
Exports all models for easier imports throughout the API.
"""

from .user import CustomUser
from .nurse import NurseTodoTask

__all__ = [
    'CustomUser',
    'NurseTodoTask'
]