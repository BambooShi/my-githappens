"""
Patient Serializers
Handles serialization for patient profile data only.
"""

import uuid
from datetime import date

from rest_framework import serializers

from ..models import PatientProfile, DailyQueueEntry


def _build_user_display_name(user):
    if not user:
        return ''
    first_name = (getattr(user, 'first_name', '') or '').strip()
    last_name = (getattr(user, 'last_name', '') or '').strip()
    full_name = f"{first_name} {last_name}".strip()
    return full_name or getattr(user, 'username', '')


def _calculate_age(date_of_birth):
    if not date_of_birth:
        return None
    today = date.today()
    years = today.year - date_of_birth.year
    if (today.month, today.day) < (date_of_birth.month, date_of_birth.day):
        years -= 1
    return max(0, years)


class PatientProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for patient profile information.
    Full patient medical and demographic data.
    """
    patient_name = serializers.SerializerMethodField()
    first_name = serializers.CharField(required=False, allow_blank=True, write_only=True)
    last_name = serializers.CharField(required=False, allow_blank=True, write_only=True)
    medical_record_number = serializers.CharField(required=False, read_only=True)
    age = serializers.IntegerField(read_only=True)

    class Meta:
        model = PatientProfile
        fields = [
            'id',
            'patient_name',
            'first_name',
            'last_name',
            'medical_record_number',
            'date_of_birth',
            'gender',
            'age',
            'address',
            'phone_number',
            'emergency_contact_name',
            'emergency_contact_phone',
            'weight_kg',
            'height_cm',
            'allergies',
            'past_medical_history',
            'past_surgeries',
            'current_medications'
        ]
        read_only_fields = ['id', 'patient_name', 'medical_record_number', 'age']

    def get_patient_name(self, obj):
        return _build_user_display_name(obj.user)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['first_name'] = (instance.user.first_name or '') if instance.user else ''
        data['last_name'] = (instance.user.last_name or '') if instance.user else ''
        return data

    # Used to update linked User's first/last name when patient profile
    # is created/updated.
    # Needed because the first/last name fields are stored in CustomUser, not PatientProfile.
    def _save_user_names(self, profile, first_name=None, last_name=None):
        user = getattr(profile, 'user', None)
        if not user:
            return

        changed_fields = []
        if first_name is not None and first_name != user.first_name:
            user.first_name = first_name
            changed_fields.append('first_name')
        if last_name is not None and last_name != user.last_name:
            user.last_name = last_name
            changed_fields.append('last_name')

        if changed_fields:
            user.save(update_fields=changed_fields)

    def create(self, validated_data):
        """
        Generate a unique MRN if it doesn't exist before saving to the DB.
        Also sync first/last name to the linked user account.
        """
        first_name = validated_data.pop('first_name', None)
        last_name = validated_data.pop('last_name', None)

        if not validated_data.get('medical_record_number'):
            # Example Format: MRN-A1B2-C3D4
            unique_id = uuid.uuid4().hex[:8].upper()
            validated_data['medical_record_number'] = f"MRN-{unique_id[:4]}-{unique_id[4:]}"

        validated_data['age'] = _calculate_age(validated_data.get('date_of_birth'))
        # Create the patient profile
        profile = super().create(validated_data)
        # Sync first/last name to the linked user account if provided
        self._save_user_names(profile, first_name, last_name)
        return profile

    def update(self, instance, validated_data):
        """
        Update profile fields and sync first/last name to linked user account.
        """
        first_name = validated_data.pop('first_name', None)
        last_name = validated_data.pop('last_name', None)

        date_of_birth = validated_data.get('date_of_birth', instance.date_of_birth)
        validated_data['age'] = _calculate_age(date_of_birth)

        profile = super().update(instance, validated_data)
        # Sync first/last name to the linked user account if provided/changed
        self._save_user_names(profile, first_name, last_name)
        return profile


class PatientSearchSerializer(serializers.ModelSerializer):
    """
    Serializer for searching and displaying patient quick-lookup info.
    Used in dropdown/search for nurse to find patient during check-in.
    """
    patient_name = serializers.SerializerMethodField()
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
            'gender',
            'date_of_birth',
            'height_cm',
            'weight_kg',
        ]
        read_only_fields = fields

    def get_patient_name(self, obj):
        return _build_user_display_name(obj.user)


class PatientVisitHistorySerializer(serializers.ModelSerializer):
    """
    Serializer for patient-facing visit history.
    Returns read-only visit details and doctor summary notes.
    """
    assigned_doctor_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = DailyQueueEntry
        fields = [
            'id',
            'visit_date',
            'check_in_time',
            'status',
            'status_display',
            'chief_complaint',
            'assigned_doctor_name',
            'doctor_summary_notes',
        ]
        read_only_fields = fields

    def get_assigned_doctor_name(self, obj):
        if not obj.assigned_doctor:
            return None
        return _build_user_display_name(obj.assigned_doctor)
