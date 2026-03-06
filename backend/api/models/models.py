'''
Deprecated: This file is no longer used. The CustomUser model has been moved to api/models/user.py for better organization.
Can refactor once fully migrated to new structure.
'''
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.conf import settings

class CustomUser(AbstractUser):
    # Add your custom fields here
    role = models.CharField(max_length=20, default='patient')  # 'doctor', 'nurse', or 'patient'
    
    def __str__(self):
        return f"{self.username} ({self.get_role()})"

    def get_role(self):
        if self.role == 'doctor': return "Doctor"
        if self.role == 'nurse': return "Nurse"
        else: return "Patient"


class PatientDirectoryEntry(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        TRANSCRIBING = 'transcribing', 'Transcribing'
        REVIEW = 'review', 'Review'
        SUCCESS = 'success', 'Success'

    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='directory_entries',
    )
    complaint = models.TextField()
    admitted_at = models.DateTimeField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    urgent = models.BooleanField(default=False)

    class Meta:
        ordering = ['-urgent', '-admitted_at']

    def __str__(self):
        return f"{self.patient.username} - {self.status}"