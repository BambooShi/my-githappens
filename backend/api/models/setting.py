"""
Setting model for storing user preferences such as accessibility settings and language choice.
"""

from django.conf import settings
from django.db import models

class UserSettings(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='settings'
    )

    font_size = models.PositiveIntegerField(default=16)
    high_contrast_mode = models.BooleanField(default=False)
    language = models.CharField(max_length=10, default='en')
    low_light_mode = models.BooleanField(default=True)
    noise_filtering = models.PositiveIntegerField(default=60)  # default 60%
    transcription_mode = models.CharField(max_length=20, choices=[
        ('fast', 'Fast'),
        ('balanced', 'Balanced'),
        ('accurate', 'Accurate'),
    ], default='balanced')
    
    # Metadata
    last_updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Settings for {self.user.username}"