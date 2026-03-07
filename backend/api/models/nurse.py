"""
Nurse Models
Nurse-specific features like notes and annotations.
"""

from django.db import models
from django.conf import settings
from .patient import DailyQueueEntry

class NurseTodoTask(models.Model):
    """
    Nurse shift todo list tasks
    Can be linked to specific patients but not required
    """
    
    nurse = models.ForeignKey(              # nurse - foreign key to CustomUser with role='nurse'
        settings.AUTH_USER_MODEL,           # Reference the CustomUser model
        on_delete=models.CASCADE,
        related_name='nurse_todos', 
        limit_choices_to={'role': 'nurse'}  # Only allow users with role 'nurse' to be assigned tasks
    )
    task_description = models.CharField(max_length=255)
    note = models.TextField(blank=True, null=True)  # Additional details like "Due by 11:30 AM • Urgent"
    patient_name = models.CharField(max_length=100, blank=True, null=True)  # Optional patient link
    patient_room = models.IntegerField(blank=True, null=True)   # Room number (e.g., 302)
    completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(blank=True, null=True)
    
    class Meta:
        ordering = ['-created_at']  # Most recent first when getting list of tasks
        
    def __str__(self):
        status = "✓" if self.completed else "○"
        patient_info = f" | {self.patient_name}" if self.patient_name else ""
        return f"{status} {self.task_description}{patient_info}"

class NurseNote(models.Model):
    """
    Notes added by nurses about a patient's queue entry.
    For triage feature in future.
    Separate from tags for more detailed observations and triage information.
    """
    queue_entry = models.ForeignKey(
        DailyQueueEntry,
        on_delete=models.CASCADE,
        related_name='nurse_notes'
    )
    
    note = models.TextField()
    note_type = models.CharField(max_length=20, choices=[
        ('triage', 'Triage Note'),
        ('observation', 'Observation'),
        ('medication', 'Medication Note'),
        ('vital_signs', 'Vital Signs'),
        ('general', 'General Note'),
    ], default='general')
    
    # Who wrote it
    nurse = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='nurse_notes',
        limit_choices_to={'role': 'nurse'}
    )
    
    # When
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['queue_entry', '-created_at']),
        ]
    
    def __str__(self):
        return f"Note by {self.nurse.get_full_name()} @ {self.created_at}"
