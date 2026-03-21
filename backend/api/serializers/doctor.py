"""
Doctor-Related Serializers
Handles doctor availability read/write operations.
"""

from rest_framework import serializers
from django.db.models import F
from django.utils import timezone
from ..models import DoctorAvailability


def _build_user_display_name(user):
    if not user:
        return ''
    first_name = (getattr(user, 'first_name', '') or '').strip()
    last_name  = (getattr(user, 'last_name',  '') or '').strip()
    full_name  = f"{first_name} {last_name}".strip()
    return full_name or getattr(user, 'username', '')


class DoctorAvailabilityReadSerializer(serializers.ModelSerializer):
    """
    Read-only serializer for doctor availability and load information.
    Used by nurses to view which doctors are available for patient assignment.
    """
    doctor_name     = serializers.SerializerMethodField()
    doctor_username = serializers.CharField(source='doctor.username', read_only=True)
    status_display  = serializers.CharField(source='get_status_display', read_only=True)
    capacity_info   = serializers.SerializerMethodField()
    is_available    = serializers.BooleanField(read_only=True)
    load_percentage = serializers.FloatField(read_only=True)

    class Meta:
        model  = DoctorAvailability
        fields = [
            'id',
            'doctor',
            'doctor_name',
            'doctor_username',
            'date',
            'status',
            'status_display',
            'current_patients',
            'max_patients',
            'is_available',
            'load_percentage',
            'capacity_info',
            'specialties',
            'shift_start',
            'shift_end',
        ]
        read_only_fields = fields

    def get_doctor_name(self, obj):
        return _build_user_display_name(obj.doctor)

    def get_capacity_info(self, obj):
        if obj.max_patients:
            used      = obj.current_patients or 0
            available = obj.max_patients - used
            return {
                'used':        used,
                'max':         obj.max_patients,
                'available':   max(0, available),
                'at_capacity': available <= 0,
            }
        return None

    @classmethod
    def get_available_queryset(cls, target_date=None):
        date = target_date or timezone.localdate()
        return DoctorAvailability.objects.filter(
            date=date,
            status='available',
            current_patients__lt=F('max_patients'),
        ).select_related('doctor')

    @classmethod
    def get_available_doctors_data(cls, target_date=None):
        queryset = cls.get_available_queryset(target_date=target_date)
        return cls(queryset, many=True).data

class DoctorAvailabilityWriteSerializer(serializers.ModelSerializer):
    """
    Write serializer for doctor availability updates.
    Doctors use this to update their status and load information.
    """
    class Meta:
        model  = DoctorAvailability
        fields = [
            'status',
            'current_patients',
            'max_patients',
            'specialties',
            'shift_start',
            'shift_end',
        ]

    def update(self, instance, validated_data):
        # Track if user explicityly sent a status update
        explicit_status_change = 'status' in validated_data

        # Apply the new data
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        at_capacity = instance.max_patients > 0 and instance.current_patients >= instance.max_patients

        if at_capacity:
            # If at capacity, force status to busy regardless of explicit status change
            # unless they are on break or offline
            if instance.status not in ['offline', 'on_break']:
                instance.status = 'busy'
        else:
            # Doctor under capacity, only auto to available if previously busy
            if not explicit_status_change and instance.status == 'busy':
                instance.status = 'available'

        instance.save()
        return instance