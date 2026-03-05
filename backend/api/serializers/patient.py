"""
Patient Serializers
Handles serialization for patient profile data only.
"""

from rest_framework import serializers

from ..models import PatientProfile


class PatientProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for patient profile information.
    Full patient medical and demographic data.
    """
    patient_name = serializers.CharField(source='user.get_full_name', read_only=True)
    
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
