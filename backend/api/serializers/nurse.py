"""
Nurse-Related Serializers
Handles serialization for nurse-specific features like todo tasks, patient assignments, etc.
"""

from rest_framework import serializers
from ..models.models import NurseTodoTask


class NurseTodoTaskSerializer(serializers.ModelSerializer):
    """
    Serializer for nurse todo tasks.
    Automatically associates task with logged-in nurse user.
    """
    # Grabs the nurse's username through the foreign key relationship, 
    # for displaying purpose in frontend.
    # TODO: can change to getting the nurse's full name instead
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
