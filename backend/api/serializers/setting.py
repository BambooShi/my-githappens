"""
Serializer for user-level application settings.
"""

from rest_framework import serializers

from ..models import UserSettings


class UserSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserSettings
        fields = [
            'font_size', 
            'high_contrast_mode', 
            'language', 
            'low_light_mode', 
            'noise_filtering', 
            'transcription_mode',
            'last_updated']
        read_only_fields = ['last_updated']

    def validate_font_size(self, value):
        # Keep backend validation aligned with frontend slider limits.
        if value < 14 or value > 22:
            raise serializers.ValidationError('font_size must be between 14 and 22.')
        return value

    def validate_noise_filtering(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError('noise_filtering must be between 0 and 100.')
        return value
    
    def validate_language(self, value):
        allowed = {'en', 'fr', 'ha'}
        if value not in allowed:
            raise serializers.ValidationError('Unsupported language. Allowed values: en, fr, ha.')
        return value

    def validate_transcription_mode(self, value):
        allowed = {'fast', 'balanced', 'accurate'}
        if value not in allowed:
            raise serializers.ValidationError('Unsupported transcription mode. Allowed values: fast, balanced, accurate.')
        return value
