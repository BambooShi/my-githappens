"""
Assignment Models
Assignment tracking and history.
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
