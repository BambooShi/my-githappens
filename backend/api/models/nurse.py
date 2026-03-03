"""
Nurse Models
Nurse-specific features like notes and annotations.
"""

from django.db import models
from django.conf import settings

from .patient import DailyQueueEntry

# merge NurseTodoNotes here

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
