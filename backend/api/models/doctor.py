"""
Doctor Models
Doctor availability and shift tracking.
"""

from django.db import models
from django.conf import settings
from django.utils import timezone


class DoctorAvailability(models.Model):
    """
    Tracks doctor availability and load for assignment.
    Separate from doctor profile to allow time-based tracking and historical data.
    """
    doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='availability_records',
        limit_choices_to={'role': 'doctor'}
    )

    date = models.DateField(default=timezone.localdate)

    # Availability status
    status = models.CharField(max_length=20, choices=[
        ('available', 'Available'),
        ('busy',      'Busy'),
        ('on_break',  'On Break'),
        ('offline',   'Offline'),
    ], default='available')

    # Current load
    current_patients = models.IntegerField(default=0)
    max_patients     = models.IntegerField(default=10)

    # Specialty matching
    specialties = models.JSONField(
        default=list,
        blank=True,
        help_text="List of specialties (e.g., ['Cardiology', 'General'])"
    )

    # Shift information
    shift_start = models.TimeField(null=True, blank=True)
    shift_end   = models.TimeField(null=True, blank=True)

    # Metadata
    last_updated = models.DateTimeField(auto_now=True)

    class Meta:
        ordering           = ['date', 'doctor']
        verbose_name_plural = 'Doctor Availabilities'
        unique_together    = ['doctor', 'date']
        indexes = [
            models.Index(fields=['date', 'status']),
        ]

    def __str__(self):
        return f"Dr. {self.doctor.get_full_name()} - {self.get_status_display()} ({self.date})"

    @property
    def is_available(self):
        return self.status == 'available' and self.current_patients < self.max_patients

    @property
    def load_percentage(self):
        if self.max_patients == 0:
            return 0
        return (self.current_patients / self.max_patients) * 100
