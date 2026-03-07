"""
User Model
Core authentication model with role-based access control.
"""

from django.contrib.auth.models import AbstractUser
from django.db import models


class CustomUser(AbstractUser):
    """
    Custom user model with role-based access control.
    Roles: 'doctor', 'nurse', 'patient'
    """
    role = models.CharField(
        max_length=20, 
        default='patient',
        choices=[
            ('doctor', 'Doctor'),
            ('nurse', 'Nurse'),
            ('patient', 'Patient'),
        ]
    )
    
    def __str__(self):
        return f"{self.username} ({self.get_role()})"

    def get_role(self):
        if self.role == 'doctor':
            return "Doctor"
        elif self.role == 'nurse':
            return "Nurse"
        else:
            return "Patient"
