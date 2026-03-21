"""
User Model
Core authentication model with role-based access control.
"""

from django.conf import settings
from django.db.models.signals import post_save
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.dispatch import receiver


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
    
    # added first_name and last_name fields to ensure they are always present
    first_name = models.CharField(max_length=30) 
    last_name = models.CharField(max_length=30)

    # Ensure email is unique and required
    email = models.EmailField(unique=True, blank=False, null=False)
    
    def __str__(self):
        return f"{self.username} ({self.get_role()})"

    def get_role(self):
        if self.role == 'doctor':
            return "Doctor"
        elif self.role == 'nurse':
            return "Nurse"
        return "Patient"
    
@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def sync_profile_from_user(sender, instance, created, **kwargs):
    """If User names are updated, sync back to PatientProfile."""
    if not created and hasattr(instance, 'patient_profile'):
        profile = instance.patient_profile
        if profile.first_name != instance.first_name or profile.last_name != instance.last_name:
            profile.first_name = instance.first_name
            profile.last_name = instance.last_name
            profile.save(update_fields=['first_name', 'last_name'])
