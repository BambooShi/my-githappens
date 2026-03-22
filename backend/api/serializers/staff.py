"""
Staff Profile Serializers
Serialization logic for doctor and nurse profile data.
"""

import uuid

from rest_framework import serializers
from django.contrib.auth import get_user_model

from ..models import DoctorProfile, NurseProfile


User = get_user_model()


def _build_user_display_name(user):
    if not user:
        return ''
    first_name = (getattr(user, 'first_name', '') or '').strip()
    last_name = (getattr(user, 'last_name', '') or '').strip()
    full_name = f"{first_name} {last_name}".strip()
    return full_name or getattr(user, 'username', '')


class BaseStaffProfileSerializer(serializers.ModelSerializer):
    """
    Shared serializer behavior for staff profile serializers.
    first_name, last_name, and email are read-only — they come from the
    user account and cannot be changed through the profile endpoint.
    """
    profile_name = serializers.SerializerMethodField()
    username = serializers.CharField(source='user.username', read_only=True)
    employee_id = serializers.CharField(required=False, read_only=True)

    def get_profile_name(self, obj):
        return _build_user_display_name(obj.user)

    def create(self, validated_data):
        if not validated_data.get('employee_id'):
            unique_id = uuid.uuid4().hex[:8].upper()
            validated_data['employee_id'] = f"EMP-{unique_id[:4]}-{unique_id[4:]}"
        return super().create(validated_data)

    def to_representation(self, instance):
        """
        Helper to include user-related fields (first_name, last_name, email) in the profile representation.
        These fields are read-only and sourced from the linked user account.
        """
        data = super().to_representation(instance)
        data['first_name'] = (instance.user.first_name or '') if instance.user else ''
        data['last_name'] = (instance.user.last_name or '') if instance.user else ''
        data['email'] = (instance.user.email or '') if instance.user else ''
        return data


class DoctorProfileSerializer(BaseStaffProfileSerializer):
    class Meta:
        model = DoctorProfile
        fields = [
            'id',
            'user',
            'username',
            'profile_name',
            'phone_number',
            'department',
            'specialty',
            'subspecialty',
            'license_number',
            'clinic_location',
            'employee_id',
            'emergency_contact_name',
            'emergency_contact_phone',
        ]
        read_only_fields = ['id', 'user', 'username', 'profile_name', 'employee_id']


class NurseProfileSerializer(BaseStaffProfileSerializer):
    class Meta:
        model = NurseProfile
        fields = [
            'id',
            'user',
            'username',
            'profile_name',
            'phone_number',
            'department',
            'station',
            'role_title',
            'employee_id',
            'license_number',
            'emergency_contact_name',
            'emergency_contact_phone',
        ]
        read_only_fields = ['id', 'user', 'username', 'profile_name', 'employee_id']
