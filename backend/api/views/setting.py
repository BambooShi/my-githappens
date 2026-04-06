"""
Views for per-user settings persistence.
"""

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from ..models import UserSettings
from ..serializers import UserSettingsSerializer


class UserSettingsView(generics.RetrieveUpdateAPIView):
    """
    ENDPOINTS:
    - GET /api/settings/ - Get current user's settings
    - PATCH /api/settings/ - Update current user's settings (partial update)
    - PUT /api/settings/ - Update current user's settings (full update)
    """

    serializer_class = UserSettingsSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        settings_obj, _ = UserSettings.objects.get_or_create(user=self.request.user)
        return settings_obj
