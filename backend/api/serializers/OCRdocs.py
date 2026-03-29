from rest_framework import serializers
from ..models import ScannedDocument
from .patient import _build_user_display_name

class ScannedDocumentSerializer(serializers.ModelSerializer):
    captured_by_name = serializers.ReadOnlyField(source='captured_by.get_full_name')
    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = ScannedDocument
        fields = [
            'id', 'patient', 'patient_name', 'document_type', 
            'ocr_data', 'captured_by', 'captured_by_name', 'created_at'
        ]
        read_only_fields = ['captured_by', 'created_at']
    
    def get_patient_name(self, obj):
        return _build_user_display_name(obj.patient.user)