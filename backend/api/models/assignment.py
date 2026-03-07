"""
Assignment & Doctor Models
Assignment tracking, history, and doctor availability.
"""

from django.db import models
from django.conf import settings
from django.utils import timezone

from .patient import DailyQueueEntry


class AssignmentHistory(models.Model):
    """
    Tracks all assignment changes for auditing and analytics.
    Useful for understanding workflow patterns and compliance.
    """
    queue_entry = models.ForeignKey(
        DailyQueueEntry,
        on_delete=models.CASCADE,
        related_name='assignment_history'
    )
    
    # What changed
    action = models.CharField(max_length=20, choices=[
        ('assigned', 'Assigned'),
        ('reassigned', 'Reassigned'),
        ('unassigned', 'Unassigned'),
        ('priority_changed', 'Priority Changed'),
        ('status_changed', 'Status Changed'),
    ])
    
    # Assignment details
    from_doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assignments_from',
        limit_choices_to={'role': 'doctor'}
    )
    to_doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assignments_to',
        limit_choices_to={'role': 'doctor'}
    )
    
    # Priority tracking
    old_priority = models.CharField(max_length=20, blank=True)
    new_priority = models.CharField(max_length=20, blank=True)
    
    # Status tracking
    old_status = models.CharField(max_length=30, blank=True)
    new_status = models.CharField(max_length=30, blank=True)
    
    # Who made the change
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='assignment_changes_made'
    )
    
    # When it happened
    timestamp = models.DateTimeField(auto_now_add=True)
    reason = models.TextField(blank=True, help_text="Optional reason for change")
    
    class Meta:
        ordering = ['-timestamp']
        verbose_name_plural = 'Assignment Histories'
        indexes = [
            models.Index(fields=['queue_entry', '-timestamp']),
        ]
    
    def __str__(self):
        return f"{self.get_action_display()} - {self.queue_entry.patient.get_full_name()} @ {self.timestamp}"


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
    
    date = models.DateField(default=timezone.now)
    
    # Availability status
    status = models.CharField(max_length=20, choices=[
        ('available', 'Available'),
        ('busy', 'Busy'),
        ('on_break', 'On Break'),
        ('offline', 'Offline'),
    ], default='available')
    
    # Current load
    current_patients = models.IntegerField(default=0)
    max_patients = models.IntegerField(default=10)
    
    # Specialty (for matching?)
    specialties = models.JSONField(
        default=list,
        blank=True,
        help_text="List of specialties (e.g., ['Cardiology', 'General'])"
    )
    
    # Shift information
    shift_start = models.TimeField(null=True, blank=True)
    shift_end = models.TimeField(null=True, blank=True)
    
    # Metadata
    last_updated = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['date', 'doctor']
        verbose_name_plural = 'Doctor Availabilities'
        unique_together = ['doctor', 'date']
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
