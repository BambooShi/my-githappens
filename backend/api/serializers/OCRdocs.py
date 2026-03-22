from rest_framework import serializers
from ..models import ScannedDocument

class ScannedDocumentSerializer(serializers.ModelSerializer):
    captured_by_name = serializers.ReadOnlyField(source='captured_by.get_full_name')

    class Meta:
        model = ScannedDocument
        fields = [
            'id', 'patient', 'document_type', 
            'ocr_data', 'captured_by', 'captured_by_name', 'created_at'
        ]
        read_only_fields = ['captured_by', 'created_at']