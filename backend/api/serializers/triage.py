"""
Nurse Triage serializer.
Stores and returns per-visit triage data captured by the nurse before doctor assignment.
"""

from rest_framework import serializers

from ..models import NurseNote


class NurseTriageNoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = NurseNote
        fields = [
            'id',
            'queue_entry',
            'nurse',
            'note_type',
            'chief_complaint',
            'hpi',
            'allergies',
            'current_medications',
            'additional_notes',
            'temperature',
            'heart_rate',
            'respiratory_rate',
            'systolic_bp',
            'diastolic_bp',
            'spo2',
            'acuity_level',
            'is_finalized',
            'finalized_at',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'queue_entry',
            'nurse',
            'is_finalized',
            'finalized_at',
            'created_at',
            'updated_at',
        ]

    def to_representation(self, instance):
        return {
            'id': instance.id,
            'queueEntryId': instance.queue_entry_id,
            'patientUserId': instance.queue_entry.patient_id,
            'nurseUserId': instance.nurse_id,
            'noteType': instance.note_type,
            'triage': {
                'chiefComplaint': instance.chief_complaint,
                'hpi': instance.hpi,
                'allergies': instance.allergies,
                'currentMedications': instance.current_medications,
                'additionalNotes': instance.additional_notes,
            },
            'vitals': {
                'temperature': instance.temperature,
                'heartRate': instance.heart_rate,
                'respiratoryRate': instance.respiratory_rate,
                'systolicBp': instance.systolic_bp,
                'diastolicBp': instance.diastolic_bp,
                'spo2': instance.spo2,
            },
            'acuityLevel': instance.acuity_level,
            'isFinalized': instance.is_finalized,
            'finalizedAt': instance.finalized_at,
            'createdAt': instance.created_at,
            'updatedAt': instance.updated_at,
        }
