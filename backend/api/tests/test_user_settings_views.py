from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from api.models import UserSettings

User = get_user_model()


class UserSettingsViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='settings_user',
            email='settings@test.com',
            password='pass1234',
            role='nurse',
            first_name='Set',
            last_name='Tings',
        )

    def test_get_creates_default_settings_when_missing(self):
        self.client.force_authenticate(self.user)

        res = self.client.get('/api/settings/')

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['font_size'], 16)
        self.assertEqual(res.data['high_contrast_mode'], False)
        self.assertEqual(res.data['language'], 'en')
        self.assertEqual(res.data['low_light_mode'], True)
        self.assertEqual(res.data['noise_filtering'], 60)
        self.assertEqual(res.data['transcription_mode'], 'balanced')
        self.assertTrue(UserSettings.objects.filter(user=self.user).exists())

    def test_patch_updates_user_settings(self):
        UserSettings.objects.create(user=self.user)
        self.client.force_authenticate(self.user)

        payload = {
            'font_size': 18,
            'high_contrast_mode': True,
            'language': 'fr',
            'low_light_mode': False,
            'noise_filtering': 80,
            'transcription_mode': 'fast'
        }
        res = self.client.patch('/api/settings/', payload, format='json')

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['font_size'], 18)
        self.assertEqual(res.data['high_contrast_mode'], True)
        self.assertEqual(res.data['language'], 'fr')
        self.assertEqual(res.data['low_light_mode'], False)
        self.assertEqual(res.data['noise_filtering'], 80)
        self.assertEqual(res.data['transcription_mode'], 'fast')

    def test_patch_rejects_invalid_language(self):
        UserSettings.objects.create(user=self.user)
        self.client.force_authenticate(self.user)

        res = self.client.patch('/api/settings/', {'language': 'es'}, format='json')

        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('language', res.data)

    def test_authentication_required(self):
        res = self.client.get('/api/settings/')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
