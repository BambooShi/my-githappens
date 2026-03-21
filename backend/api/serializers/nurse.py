"""
Nurse-Related Serializers
Handles serialization for nurse-specific features: todo tasks, queue management, patient assignment, tagging, etc.
"""

from rest_framework import serializers
from django.utils import timezone
from django.db.models import F

from ..models import (
    NurseTodoTask,
    PatientTag,
    DailyQueueEntry,
    DoctorAvailability,
    AssignmentHistory
)

def _build_user_display_name(user):
    if not user:
        return ''
    first_name = (getattr(user, 'first_name', '') or '').strip()
    last_name = (getattr(user, 'last_name', '') or '').strip()
    full_name = f"{first_name} {last_name}".strip()
    return full_name or getattr(user, 'username', '')

class NurseTodoTaskSerializer(serializers.ModelSerializer):
    """
    Serializer for nurse todo tasks.
    Automatically associates task with logged-in nurse user.
    """
    # Grabs the nurse's username through the foreign key relationship, 
    # for displaying purpose in frontend.
    nurse_username = serializers.ReadOnlyField(source='nurse.username')
    
    class Meta:
        model = NurseTodoTask
        fields = [
            'id',
            'nurse',
            'nurse_username',  # TODO: change to full name later if wanted
            'task_description',
            'note',
            'patient_name',
            'patient_room',
            'completed',
            'created_at',
            'completed_at'
        ]
        read_only_fields = ['id', 'nurse', 'created_at', 'completed_at']
    
    def create(self, validated_data):
        """
        Auto-assign the nurse from request context as the nurse for the task.
        """
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            validated_data['nurse'] = request.user
        return super().create(validated_data)



class NurseTodoTaskSerializer(serializers.ModelSerializer):
    """
    Serializer for nurse todo tasks.
    Automatically associates task with logged-in nurse user.
    """
    # Grabs the nurse's username through the foreign key relationship, 
    # for displaying purpose in frontend.
    nurse_username = serializers.ReadOnlyField(source='nurse.username')

    # Explicitly optional to not trigger type-coercion validation error
    patient_name = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    patient_room = serializers.IntegerField(required=False, allow_null=True)
    note = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    
    class Meta:
        model = NurseTodoTask
        fields = [
            'id',
            'nurse',
            'nurse_username',  # TODO: change to full name later if wanted
            'task_description',
            'note',
            'patient_name',
            'patient_room',
            'completed',
            'created_at',
            'completed_at'
        ]
        read_only_fields = ['id', 'nurse', 'created_at', 'completed_at']
    
    def create(self, validated_data):
        """
        Auto-assign the nurse from request context as the nurse for the task.
        """
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            validated_data['nurse'] = request.user
        return super().create(validated_data)

class PatientTagSerializer(serializers.ModelSerializer):
    """
    Serializer for patient tags/flags/alerts.
    Allows nurses to add flexible annotations to queue entries.
    """
    tag_type_display = serializers.CharField(source='get_tag_type_display', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = PatientTag
        fields = [
            'id',
            'queue_entry',
            'tag_type',
            'tag_type_display',
            'label',
            'description',
            'color',
            'icon',
            'is_active',
            'is_system_generated',
            'created_by',
            'created_by_name',
            'created_at'
        ]
        read_only_fields = ['id', 'is_system_generated', 'created_by', 'created_by_name', 'created_at']

    def get_created_by_name(self, obj):
        return _build_user_display_name(obj.created_by)
    
    def create(self, validated_data):
        """
        Check-first tag creation: reactivate existing soft-deleted tags 
        instead of creating duplicates.
        
        When a nurse removes a tag (is_active=False) and re-adds it:
        - If the tag already exists for this queue entry: set is_active=True
        - If the tag is new: create a new entry
        
        This prevents duplicate records and preserves the is_active history toggle.
        Auto-assigns created_by to the logged-in nurse.
        """
        queue_entry = validated_data.get('queue_entry')
        label = validated_data.get('label')
        
        # Check if tag with same label already exists for this queue entry
        existing_tag = PatientTag.objects.filter(
            queue_entry=queue_entry,
            label=label
        ).first()
        
        if existing_tag:
            # Reactivate if soft-deleted, otherwise return as-is
            if not existing_tag.is_active:
                existing_tag.is_active = True
                existing_tag.save()
            return existing_tag
        
        # Create new tag if doesn't exist
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            validated_data['created_by'] = request.user
        return super().create(validated_data)


class DoctorAvailabilityReadSerializer(serializers.ModelSerializer):
    """
    Serializer for reading doctor availability and load information.
    Used to filter/display which doctors are available for nurse to assign patients.
    """
    doctor_name = serializers.SerializerMethodField()
    doctor_username = serializers.CharField(source='doctor.username', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    capacity_info = serializers.SerializerMethodField()
    is_available = serializers.BooleanField(read_only=True)
    load_percentage = serializers.FloatField(read_only=True)
    
    class Meta:
        model = DoctorAvailability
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
            'shift_end'
        ]
        read_only_fields = fields

    def get_doctor_name(self, obj):
        return _build_user_display_name(obj.doctor)
    
    def get_capacity_info(self, obj):
        """
        Return human-readable capacity information.
        Helps frontend determine if doctor can take more patients.
        """
        if obj.max_patients:
            used = obj.current_patients or 0
            available = obj.max_patients - used
            return {
                'used': used,
                'max': obj.max_patients,
                'available': max(0, available),
                'at_capacity': available <= 0
            }
        return None


class DailyQueueEntryCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating new patient queue entries.
    Used by nurses during patient check-in.
    Automatically sets:
    - status: 'checked_in'
    - assigned_doctor: None (unassigned by default)
    - visit_date: today
    - check_in_time: now
    """
    patient_name = serializers.CharField(
        write_only=True,
        required=False,
        help_text="Patient's full name (for lookup or display)"
    )
    patient_id = serializers.CharField(
        write_only=True,
        required=False,
        help_text="Patient ID (medical record number or username)"
    )
    
    class Meta:
        model = DailyQueueEntry
        fields = [
            'id',
            'patient',
            'patient_name',
            'patient_id',
            'visit_date',
            'check_in_time',
            'chief_complaint',
            'priority',
            'status',
            'assigned_doctor',
            'estimated_wait_time'
        ]
        read_only_fields = ['id', 'visit_date', 'check_in_time', 'status', 'assigned_doctor']
    
    def create(self, validated_data):
        """
        Create a new queue entry with defaults.
        Note: created_by is set by perform_create() in the view.
        """
        validated_data.pop('patient_name', None)
        validated_data.pop('patient_id', None)
        
        queue_entry = DailyQueueEntry.objects.create(
            status='checked_in',
            assigned_doctor=None,
            **validated_data
        )
        return queue_entry


class DailyQueueEntryListSerializer(serializers.ModelSerializer):
    """
    Serializer for displaying queue entries in list view.
    Includes patient info, status, priority, assignment details, and active tags.
    Automatically sorted by priority (highest first) via model Meta.
    """
    patient_name = serializers.SerializerMethodField()
    patient_username = serializers.CharField(source='patient.username', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)
    assigned_doctor_name = serializers.SerializerMethodField()
    assigned_by_name = serializers.SerializerMethodField()
    triage_nurse_name = serializers.SerializerMethodField()
    wait_time_minutes = serializers.SerializerMethodField()
    triage_notes = serializers.SerializerMethodField()
    tags = serializers.SerializerMethodField()
    
    class Meta:
        model = DailyQueueEntry
        fields = [
            'id',
            'patient',
            'patient_name',
            'patient_username',
            'visit_date',
            'check_in_time',
            'chief_complaint',
            'status',
            'status_display',
            'priority',
            'priority_display',
            'assigned_doctor',
            'assigned_doctor_name',
            'assigned_by',
            'assigned_by_name',
            'assigned_at',
            'triage_nurse',
            'triage_nurse_name',
            'triage_notes',
            'wait_time_minutes',
            'room_number',
            'bed_number',
            'tags',
            'created_at'
        ]
        read_only_fields = fields
    
    def get_wait_time_minutes(self, obj):
        """
        Calculate current wait time in minutes.
        Returns None if service has started.
        """
        wait_time = obj.wait_time       
        return round(wait_time) if wait_time else None

    def get_patient_name(self, obj):
        return _build_user_display_name(obj.patient)

    def get_assigned_doctor_name(self, obj):
        return _build_user_display_name(obj.assigned_doctor) if obj.assigned_doctor else None

    def get_assigned_by_name(self, obj):
        return _build_user_display_name(obj.assigned_by) if obj.assigned_by else None

    def get_triage_nurse_name(self, obj):
        return _build_user_display_name(obj.triage_nurse) if obj.triage_nurse else None
    
    def get_triage_notes(self, obj):
        """
        Get the latest triage note for this queue entry.
        Returns the note text or None if no triage note exists.
        """
        triage_note = obj.nurse_notes.filter(note_type='triage').first()
        return triage_note.note if triage_note else None
    
    def get_tags(self, obj):
        """
        Get all active tags for this queue entry using reverse 
        relationship to PatientTag.
        Returns serialized tag data with label, description, color, etc.
        """
        active_tags = obj.tags.filter(is_active=True)
        return PatientTagSerializer(active_tags, many=True).data


class DailyQueueEntryAssignSerializer(serializers.ModelSerializer):
    """
    Serializer for assigning queue entries to doctors.
    Includes filtering by doctor availability.
    """
    available_doctors = serializers.SerializerMethodField()
    assigned_doctor = serializers.PrimaryKeyRelatedField(
        queryset=DailyQueueEntry._meta.get_field('assigned_doctor').remote_field.model.objects.filter(role='doctor'),
        required=False,
        allow_null=True
    )
    
    class Meta:
        model = DailyQueueEntry
        fields = [
            'id',
            'patient',
            'assigned_doctor',
            'available_doctors',
            'status',
            'priority'
        ]
        read_only_fields = ['id', 'patient', 'status', 'priority']
    
    def get_available_doctors(self, obj):
        """
        Get only doctors who are available today.
        Excludes doctors who are:
        - on_break
        - offline
        - at_capacity
        """
        today = timezone.now().date()
        
        available = DoctorAvailability.objects.filter(
            date=today,
            status__in=['available', 'busy']
        ).exclude(
            current_patients__gte=F('max_patients')
        ).select_related('doctor')
        
        serializer = DoctorAvailabilityReadSerializer(available, many=True)
        return serializer.data
    
    def validate_assigned_doctor(self, value):
        """
        Validate that the assigned doctor is available.
        Allow None to support unassignment.
        """
        if value is None:
            return value
        
        today = timezone.now().date()
        
        availability = DoctorAvailability.objects.filter(
            doctor=value,
            date=today,
            status__in=['available', 'busy']
        ).first()
        
        if not availability:
            raise serializers.ValidationError(
                f"Doctor {_build_user_display_name(value)} is not available for assignment."
            )
        
        if availability.max_patients and availability.current_patients >= availability.max_patients:
            raise serializers.ValidationError(
                f"Doctor {_build_user_display_name(value)} is at maximum capacity."
            )
        
        return value
    
    def update(self, instance, validated_data):
        """
        Update queue entry with doctor assignment.
        Also creates an AssignmentHistory record and updates doctor availability counts.
        """
        old_doctor = instance.assigned_doctor
        new_doctor = validated_data.get('assigned_doctor', old_doctor)
        changed_by = self.context['request'].user
        today = timezone.now().date()
        
        # Only update patient counts if the doctor actually changed
        if old_doctor != new_doctor:
            # Decrement old doctor
            if old_doctor:
                DoctorAvailability.objects.filter(doctor=old_doctor, date=today).update(
                    current_patients=F('current_patients') - 1
                )
            
            # Increment new doctor
            if new_doctor:
                DoctorAvailability.objects.filter(doctor=new_doctor, date=today).update(
                    current_patients=F('current_patients') + 1
                )

        # Update the queue entry assignment field
        instance.assigned_doctor = new_doctor

        if new_doctor is None:
            instance.assigned_at = None
            instance.assigned_by = None
            instance.status = 'pending_assignment'
            action = 'unassigned'
        else:
            instance.status = 'in_service'
            # If it's a brand new assignment, update the timestamp
            if old_doctor != new_doctor:
                instance.assigned_at = timezone.now()
                instance.assigned_by = changed_by
                action = 'reassigned' if old_doctor else 'assigned'
            else:
                action = 'assigned' # No change, but maybe updating 'reason'

        instance.save()

        # Create an assignment history record
        AssignmentHistory.objects.create(
            queue_entry=instance,
            action=action,
            from_doctor=old_doctor,
            to_doctor=new_doctor,
            changed_by=changed_by,
            reason=validated_data.get('reason', '')
        )
        
        return instance


class DailyQueueEntryUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating priority and other queue entry details.
    Allows nurses to update patient info after initial check-in.
    """
    
    class Meta:
        model = DailyQueueEntry
        fields = [
            'id',
            'chief_complaint',
            'priority',
            'status'
        ]
        read_only_fields = ['id']
    
    def update(self, instance, validated_data):
        """
        Update queue entry priority and/or status.
        Optionally creates AssignmentHistory if priority changes.
        Handles doctor availability when patient is discharged (status='completed' or 'cancelled').
        """
        old_priority = instance.priority
        new_priority = validated_data.get('priority', old_priority)
        
        old_status = instance.status
        new_status = validated_data.get('status', old_status)
        
        instance.chief_complaint = validated_data.get('chief_complaint', instance.chief_complaint)
        instance.priority = new_priority
        instance.status = new_status
        instance.save()
        
        # Record priority change in history if it changed
        if old_priority != new_priority:
            AssignmentHistory.objects.create(
                queue_entry=instance,
                action='priority_changed',
                old_priority=old_priority,
                new_priority=new_priority,
                changed_by=self.context['request'].user,
                reason=f"Priority updated from {old_priority} to {new_priority}"
            )
        
        # Clear doctor availability when patient is discharged or cancelled
        if new_status in ['completed', 'cancelled'] and old_status not in ['completed', 'cancelled']:
            if instance.assigned_doctor:
                today = timezone.now().date()
                DoctorAvailability.objects.filter(
                    doctor=instance.assigned_doctor,
                    date=today
                ).update(
                    current_patients=F('current_patients') - 1
                )
        
        return instance


class AssignmentHistorySerializer(serializers.ModelSerializer):
    """
    Serializer for assignment history tracking.
    Shows audit trail of all assignment changes.
    """
    action_display = serializers.CharField(source='get_action_display', read_only=True)
    from_doctor_name = serializers.SerializerMethodField()
    to_doctor_name = serializers.SerializerMethodField()
    changed_by_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    
    class Meta:
        model = AssignmentHistory
        fields = [
            'id',
            'queue_entry',
            'patient_name',
            'action',
            'action_display',
            'from_doctor',
            'from_doctor_name',
            'to_doctor',
            'to_doctor_name',
            'old_priority',
            'new_priority',
            'old_status',
            'new_status',
            'changed_by',
            'changed_by_name',
            'timestamp',
            'reason'
        ]
        read_only_fields = fields

    def get_from_doctor_name(self, obj):
        return _build_user_display_name(obj.from_doctor) if obj.from_doctor else None

    def get_to_doctor_name(self, obj):
        return _build_user_display_name(obj.to_doctor) if obj.to_doctor else None

    def get_changed_by_name(self, obj):
        return _build_user_display_name(obj.changed_by)

    def get_patient_name(self, obj):
        return _build_user_display_name(obj.queue_entry.patient)
