"""
Staff Profile Models
Role-specific profile information for doctors and nurses.
"""

from django.conf import settings
from django.db import models


class BaseStaffProfile(models.Model):
    """
    Shared profile fields for staff roles.
    """
    phone_number = models.CharField(max_length=20, blank=True)
    department = models.CharField(max_length=100, blank=True)
    employee_id = models.CharField(max_length=50, blank=True)
    license_number = models.CharField(max_length=100, blank=True)
    emergency_contact_name = models.CharField(max_length=100, blank=True)
    emergency_contact_phone = models.CharField(max_length=20, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class DoctorProfile(BaseStaffProfile):
    """
    Extended profile fields specific to doctors.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='doctor_profile',
        limit_choices_to={'role': 'doctor'}
    )

    specialty = models.CharField(max_length=100, blank=True)
    subspecialty = models.CharField(max_length=100, blank=True)
    clinic_location = models.CharField(max_length=150, blank=True)

    class Meta:
        ordering = ['user__last_name', 'user__first_name']

    def __str__(self):
        return f"Dr. {self.user.get_full_name() or self.user.username}"


class NurseProfile(BaseStaffProfile):
    """
    Extended profile fields specific to nurses.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='nurse_profile',
        limit_choices_to={'role': 'nurse'}
    )

    station = models.CharField(max_length=100, blank=True)
    role_title = models.CharField(max_length=100, blank=True)

    class Meta:
        ordering = ['user__last_name', 'user__first_name']

    def __str__(self):
        return f"Nurse {self.user.get_full_name() or self.user.username}"
