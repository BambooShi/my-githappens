"""
Nurse Models
Nurse-specific features like notes and annotations.
"""

from django.db import models
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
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
    
    # Triage narrative fields — primary Whisper and MedSpaCy targets
    chief_complaint = models.TextField(
        blank=True,
        help_text="Primary reason the patient is seeking care (e.g., 'Sharp chest pain for 2 hours')"
    )
    hpi = models.TextField(
        blank=True,
        help_text="History of Present Illness: how/when symptoms started, progression, severity"
    )
    allergies = models.CharField(
        max_length=500,
        default='NKDA',
        help_text="Known drug/food allergies. 'NKDA' = No Known Drug Allergies"
    )
    current_medications = models.TextField(
        blank=True,
        help_text="Active medications — OCR/MedSpaCy scan target (nurse can scan pill bottles)"
    )
    additional_notes = models.TextField(
        blank=True,
        help_text="Any other clinical observations not captured by the structured fields above"
    )

    # Note type for easy extension in future
    note_type = models.CharField(max_length=20, choices=[
        ('triage', 'Initial Triage'),
        ('follow_up', 'Follow-up Observation'),
        ('medication', 'Medication Administered'),
        ('discharge', 'Discharge Instructions'),
    ], default='triage')

    # Structured vitals
    temperature = models.DecimalField(max_digits=4, decimal_places=1, null=True, blank=True)
    heart_rate = models.PositiveIntegerField(null=True, blank=True)
    respiratory_rate = models.PositiveIntegerField(null=True, blank=True)
    systolic_bp = models.PositiveIntegerField(null=True, blank=True)
    diastolic_bp = models.PositiveIntegerField(null=True, blank=True)
    spo2 = models.PositiveIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(100)],
        null=True,
        blank=True,
        help_text="Oxygen Saturation %"
    )
    
    # ESI Scale: 1-5
    acuity_level = models.PositiveSmallIntegerField(
        choices=[
            (1, 'Critical'),
            (2, '2 - Emergent'),
            (3, '3 - Urgent'),
            (4, '4 - Less Urgent'),
            (5, '5 - Non-Urgent'),
        ],
        null=True, 
        blank=True
    )

    # Workflow
    is_finalized = models.BooleanField(default=False)
    finalized_at = models.DateTimeField(null=True, blank=True)

    # Metadata
    nurse = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='nurse_notes',
        limit_choices_to={'role': 'nurse'}
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['queue_entry', '-created_at']),
        ]

    def __str__(self):
        return f"{self.get_note_type_display()} by {self.nurse.username} - {self.created_at.strftime('%H:%M')}"

    @property
    def is_emergency(self):
        """Helper to quickly highlight dangerous entries in the UI"""
        return self.acuity_level in [1, 2] or (self.spo2 and self.spo2 < 90)