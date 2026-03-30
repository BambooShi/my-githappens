"""
Doctor Session serializers.
Stores and returns per-visit consultation + diagnosis data.
"""

from rest_framework import serializers

from ..models import DoctorSessionRecord, ScannedDocument


class DoctorSessionRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = DoctorSessionRecord
        fields = [
            'id',
            'queue_entry',
            'patient',
            'doctor',
            'blood_pressure_systolic',
            'blood_pressure_diastolic',
            'heart_rate',
            'respiratory_rate',
            'temperature_c',
            'oxygen_saturation',
            'physical_exam_general',
            'physical_exam_heent',
            'physical_exam_cardiovascular',
            'physical_exam_respiratory',
            'physical_exam_abdomen',
            'physical_exam_neuro',
            'capacity_assessment',
            'additional_notes',
            'primary_diagnosis',
            'differential_diagnosis',
            'clinical_impression',
            'is_finalized',
            'finalized_at',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'queue_entry',
            'patient',
            'doctor',
            'is_finalized',
            'finalized_at',
            'created_at',
            'updated_at',
        ]

    def to_representation(self, instance):
        return {
            'id': instance.id,
            'queueEntryId': instance.queue_entry_id,
            'patientUserId': instance.patient_id,
            'doctorUserId': instance.doctor_id,
            'consultation': {
                'vitals': {
                    'bloodPressureSystolic': instance.blood_pressure_systolic,
                    'bloodPressureDiastolic': instance.blood_pressure_diastolic,
                    'heartRate': instance.heart_rate,
                    'respiratoryRate': instance.respiratory_rate,
                    'temperature': instance.temperature_c,
                    'oxygenSaturation': instance.oxygen_saturation,
                },
                'physicalExam': {
                    'general': instance.physical_exam_general,
                    'heent': instance.physical_exam_heent,
                    'cardiovascular': instance.physical_exam_cardiovascular,
                    'respiratory': instance.physical_exam_respiratory,
                    'abdomen': instance.physical_exam_abdomen,
                    'neuro': instance.physical_exam_neuro,
                },
                'capacity': {
                    'assessment': instance.capacity_assessment,
                },
                'additionalNotes': instance.additional_notes,
            },
            'diagnosis': {
                'primaryDiagnosis': instance.primary_diagnosis,
                'differentialDiagnosis': instance.differential_diagnosis,
                'clinicalImpression': instance.clinical_impression,
            },
            'prescriptions': [
                {
                    'id': doc.id,
                    'medicationName': doc.ocr_data.get('medication', ''),
                    'dosage': doc.ocr_data.get('dosage', ''),
                    'rxNumber': doc.ocr_data.get('rx number', ''),
                    'instructions': doc.ocr_data.get('instructions', ''),
                }
                for doc in ScannedDocument.objects.filter(
                    session_record=instance,
                    document_type='prescription',
                ).order_by('created_at')
            ],
            'isFinalized': instance.is_finalized,
            'finalizedAt': instance.finalized_at,
            'createdAt': instance.created_at,
            'updatedAt': instance.updated_at,
        }
