"""
Patient Serializers
Handles serialization for patient profile data only.
"""

import uuid

from rest_framework import serializers

from ..models import PatientProfile


class PatientProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for patient profile information.
    Full patient medical and demographic data.
    """
    patient_name = serializers.CharField(source='user.get_full_name', read_only=True)
    medical_record_number = serializers.CharField(required=False, read_only=True)
    
    class Meta:
        model = PatientProfile
        fields = [
            'id',
            'patient_name',
            'medical_record_number',
            'date_of_birth',
            'gender',
            'age',
            'allergies',
            'current_medications'
        ]
        read_only_fields = ['id', 'patient_name']
        
    def create(self, validated_data):
        """
        Generate a unique MRN if it doesn't exist before saving to the DB.
        """
        if not validated_data.get('medical_record_number'):
            # Example Format: MRN-A1B2-C3D4
            unique_id = uuid.uuid4().hex[:8].upper()
            validated_data['medical_record_number'] = f"MRN-{unique_id[:4]}-{unique_id[4:]}"
            
        return super().create(validated_data)


class PatientSearchSerializer(serializers.ModelSerializer):
    """
    Serializer for searching and displaying patient quick-lookup info.
    Used in dropdown/search for nurse to find patient during check-in.
    """
    patient_name = serializers.CharField(source='user.get_full_name', read_only=True)
    patient_username = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = PatientProfile
        fields = [
            'id',
            'user',
            'patient_name',
            'patient_username',
            'medical_record_number',
            'age',
            'gender'
        ]
        read_only_fields = fields
