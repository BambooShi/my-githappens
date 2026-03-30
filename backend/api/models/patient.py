"""
Patient Models
Patient profile, queue management, and patient-related features.
"""

from django.db import models
from django.conf import settings
from django.utils import timezone
from django.core.validators import MinValueValidator, MaxValueValidator


def get_today():
    """Return today's date (for DateField defaults)."""
    return timezone.now().date()


class PatientProfile(models.Model):
    """
    Extended profile for patients beyond CustomUser.
    Separates medical info from authentication data.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='patient_profile',
        limit_choices_to={'role': 'patient'}
    )

    first_name = models.CharField(max_length=150, blank=True)
    last_name = models.CharField(max_length=150, blank=True)
    
    medical_record_number = models.CharField(max_length=50, unique=True)  # i.e. MRN or Patient ID

    # Demographics
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=20, choices=[
        ('male', 'Male'),
        ('female', 'Female'),
        ('other', 'Other'),
        ('prefer not to say', 'Prefer not to say'),
    ], blank=True)
    age = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(0), MaxValueValidator(120)])
    address = models.TextField(blank=True)
    phone_number = models.CharField(max_length=20, blank=True)
    emergency_contact_name = models.CharField(max_length=100, blank=True)
    emergency_contact_phone = models.CharField(max_length=20, blank=True)

    # Current health status (vitals)
    weight_kg = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(0)]
    )
    height_cm = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(0)]
    )

    # Medical history
    past_medical_history = models.TextField(
        blank=True, help_text="Past illnesses and chronic conditions"
    )
    past_surgeries = models.TextField(blank=True, help_text="List of past surgeries")
    allergies = models.TextField(
        blank=True, default="None", help_text="List known allergies or 'None'"
    )
    current_medications = models.TextField(blank=True, help_text="List of current medications")

    # Clinical context
    last_visit_date = models.DateField(null=True, blank=True)
    primary_doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='primary_patients',
        limit_choices_to={'role': 'doctor'}
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['user__last_name', 'user__first_name']
        indexes = [
            models.Index(fields=['medical_record_number']),
        ]

    
    def __str__(self):
        return f"{self.user.get_full_name()} - MRN: {self.medical_record_number}"


class DailyQueueEntry(models.Model):
    """
    Represents a patient in the daily queue.
    Tracks from their arrival to completion.
    One entry per visit per day.
    """
    
    # Status choices
    STATUS_CHOICES = [
        ('checked_in', 'Checked In'),
        ('in_triage', 'In Triage'),
        ('pending_assignment', 'Pending Assignment'),
        ('assigned', 'Assigned'),
        ('in_service', 'In Service'),
        ('awaiting_labs', 'Awaiting Labs'),
        ('ready_discharge', 'Ready for Discharge'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    
    # Priority levels
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]
    
    # Core fields
    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='queue_entries',
        limit_choices_to={'role': 'patient'}
    )
    
    # Visit information
    visit_date = models.DateField(default=get_today)
    check_in_time = models.DateTimeField(default=timezone.now)
    chief_complaint = models.TextField(
        help_text="Patient's main reason for visit"
    )
    doctor_summary_notes = models.TextField(
        blank=True,
        default='',
        help_text="Doctor-authored summary notes for this visit (read-only to patient)"
    )
    
    # Status tracking
    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default='checked_in'
    )
    priority = models.CharField(
        max_length=20,
        choices=PRIORITY_CHOICES,
        default='medium'
    )
    
    # Nurse triage tracking
    triage_nurse = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='triage_patients',
        limit_choices_to={'role': 'nurse'}
    )
    triage_started_at = models.DateTimeField(null=True, blank=True)
    triage_ended_at = models.DateTimeField(null=True, blank=True)

    # Assignment tracking
    assigned_doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_patients',
        limit_choices_to={'role': 'doctor'}
    )
    assigned_at = models.DateTimeField(null=True, blank=True)
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assignments_made',
        limit_choices_to={'role': 'nurse'}
    )
    
    # Service tracking
    service_started_at = models.DateTimeField(null=True, blank=True)
    service_ended_at = models.DateTimeField(null=True, blank=True)
    
    # Additional fields
    room_number = models.CharField(max_length=20, blank=True)
    bed_number = models.CharField(max_length=20, blank=True)
    estimated_wait_time = models.IntegerField(
        null=True,
        blank=True,
        help_text="Estimated wait in minutes"
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='queue_entries_created'
    )
    
    class Meta:
        ordering = [
            models.Case(
                models.When(priority='critical', then=models.Value(1)),
                models.When(priority='high', then=models.Value(2)),
                models.When(priority='medium', then=models.Value(3)),
                models.When(priority='low', then=models.Value(4)),
                default=models.Value(5),
                output_field=models.IntegerField(),
            ),
            'check_in_time',
        ]
        verbose_name_plural = 'Daily Queue Entries'
        indexes = [
            models.Index(fields=['visit_date', 'status']),
            models.Index(fields=['assigned_doctor', 'status']),
            models.Index(fields=['priority', 'check_in_time']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['patient', 'visit_date'],
                condition=~models.Q(status__in=['completed', 'cancelled']),
                name='unique_active_entry_per_patient_per_day'
            )
        ]
    
    def __str__(self):
        return f"{self.patient.get_full_name()} - {self.get_status_display()} ({self.visit_date})"
    
    @property
    def wait_time(self):
        """Calculate current wait time in minutes"""
        if self.service_started_at:
            return None
        return (timezone.now() - self.check_in_time).total_seconds() / 60
    
    def assign_to_doctor(self, doctor, assigned_by):
        """Assign this patient to a doctor"""
        self.assigned_doctor = doctor
        self.assigned_by = assigned_by
        self.assigned_at = timezone.now()
        self.status = 'assigned'
        self.save()
    
    def start_service(self):
        """Mark service as started"""
        self.service_started_at = timezone.now()
        self.status = 'in_service'
        self.save()
    
    def complete_visit(self):
        """Mark visit as completed"""
        self.service_ended_at = timezone.now()
        self.status = 'completed'
        self.save()


class DoctorSessionRecord(models.Model):
    """
    Per-visit doctor chart data.
    One record per queue entry/session so historical visits remain distinct.
    """

    queue_entry = models.OneToOneField(
        DailyQueueEntry,
        on_delete=models.CASCADE,
        related_name='session_record'
    )
    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='session_records',
        limit_choices_to={'role': 'patient'}
    )
    doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='authored_session_records',
        limit_choices_to={'role': 'doctor'}
    )

    # Consultation - vitals
    blood_pressure_systolic = models.IntegerField(null=True, blank=True)
    blood_pressure_diastolic = models.IntegerField(null=True, blank=True)
    heart_rate = models.IntegerField(null=True, blank=True)
    respiratory_rate = models.IntegerField(null=True, blank=True)
    temperature_c = models.DecimalField(max_digits=4, decimal_places=1, null=True, blank=True)
    oxygen_saturation = models.IntegerField(null=True, blank=True)

    # Consultation - physical exam
    physical_exam_general = models.TextField(blank=True)
    physical_exam_heent = models.TextField(blank=True)
    physical_exam_cardiovascular = models.TextField(blank=True)
    physical_exam_respiratory = models.TextField(blank=True)
    physical_exam_abdomen = models.TextField(blank=True)
    physical_exam_neuro = models.TextField(blank=True)

    # Consultation - assessment
    capacity_assessment = models.TextField(blank=True)
    additional_notes = models.TextField(blank=True)

    # Diagnosis
    primary_diagnosis = models.TextField(blank=True)
    differential_diagnosis = models.TextField(blank=True)
    clinical_impression = models.TextField(blank=True)

    # Workflow
    is_finalized = models.BooleanField(default=False)
    finalized_at = models.DateTimeField(null=True, blank=True)

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['patient', '-created_at']),
            models.Index(fields=['doctor', '-created_at']),
        ]

    def __str__(self):
        return f"Session Record #{self.id} - Queue {self.queue_entry_id}"


class PatientTag(models.Model):
    """
    Flexible tagging system for patients.
    Can be used for extra tags, like: flags, alerts, special requirements, etc.
    Nurse-added or system-generated.
    """
    
    TAG_TYPES = [
        ('priority', 'Priority Flag'),
        ('alert', 'Medical Alert'),
        ('requirement', 'Special Requirement'),
        ('note', 'General Note'),
    ]
    
    queue_entry = models.ForeignKey(
        DailyQueueEntry,
        on_delete=models.CASCADE,
        related_name='tags'
    )

    tag_type = models.CharField(max_length=20, choices=TAG_TYPES)
    label = models.CharField(max_length=100, help_text="Short tag label")
    description = models.TextField(blank=True, help_text="Detailed description")
    
    # Visual customization (for frontend)
    color = models.CharField(
        max_length=20,
        default='blue',
        help_text="Color code for UI display"
    )
    icon = models.CharField(
        max_length=50,
        blank=True,
        help_text="Icon name (e.g., 'alert', 'warning')"
    )
    
    # Tag management
    is_active = models.BooleanField(default=True)
    is_system_generated = models.BooleanField(
        default=False,
        help_text="True if tag was auto-generated by system"
    )
    
    # Who added it
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='tags_created'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['queue_entry', 'is_active']),
            models.Index(fields=['tag_type', 'is_active']),
        ]
    
    def __str__(self):
        return f"{self.get_tag_type_display()}: {self.label}"
