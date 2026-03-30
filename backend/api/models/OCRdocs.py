from django.db import models
from django.conf import settings
from .patient import PatientProfile

class ScannedDocument(models.Model):
    """
    Stores OCR text results from uploaded patient documents.
    Linked to PatientProfile (One-to-Many).
    """
    DOC_TYPES = [
        ('id', 'Government ID'),
        ('prescription', 'Prescription'),
        ('medical_history', 'Medical History'),
        ('other', 'Other Document'),
    ]
    patient = models.ForeignKey(
        PatientProfile, 
        on_delete=models.CASCADE, 
        related_name='scanned_documents'
    )
    document_type = models.CharField(max_length=20, choices=DOC_TYPES)
    ocr_data = models.JSONField(
        help_text="Structured results from the OCR engine"
    )
    captured_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='captured_scans',
        limit_choices_to={'role': 'nurse'}
    )
    session_record = models.ForeignKey(
        'DoctorSessionRecord',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='prescriptions',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ['-created_at']
        verbose_name = "Scanned Document"
    def __str__(self):
        return f"{self.get_document_type_display()} - {self.patient.last_name} ({self.created_at.date()})"