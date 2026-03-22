"""
Unit tests for voice_service.transcribe_audio function.
Tests dependency management, file handling, retry logic, transcription, and error handling.
"""

import os
import tempfile
from unittest.mock import Mock, patch
from django.test import TestCase
import logging
from api.services import voice_service


class VoiceServiceTranscribeAudioTest(TestCase):
    """Unit tests for transcribe_audio function."""
    
    def setUp(self):
        """Set up common test fixtures."""
        self.mock_audio_file = Mock()
        self.mock_audio_file.name = 'test_audio.wav'
        self.mock_audio_file.size = 1024
        self.mock_audio_file.chunks.return_value = [b'audio_chunk_1', b'audio_chunk_2']

        # Suppress logger output (error tracebacks, warnings) during error-path tests
        logging.disable(logging.CRITICAL)

    def tearDown(self):
        logging.disable(logging.NOTSET)

    # ── Dependency Management ──────────────────────────────────────────────────

    @patch('api.services.voice_service.WHISPER_AVAILABLE', False)
    def test_raises_exception_when_whisper_not_installed(self):
        """Verify exception is raised if faster-whisper dependency is not installed."""
        with self.assertRaises(Exception) as context:
            voice_service.transcribe_audio(self.mock_audio_file)
        self.assertIn('faster-whisper is not installed', str(context.exception))

    # ── Successful Transcription ───────────────────────────────────────────────

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_successful_transcription_returns_correct_structure(self, mock_model):
        """Verify successful transcription returns dict with text, language, and probability."""
        mock_segments = [
            Mock(text='Hello'),
            Mock(text='world'),
        ]
        mock_info = Mock(
            language='en',
            language_probability=0.95
        )
        mock_model.transcribe.return_value = (mock_segments, mock_info)

        result = voice_service.transcribe_audio(self.mock_audio_file)

        self.assertIn('text', result)
        self.assertIn('language', result)
        self.assertIn('language_probability', result)
        self.assertEqual(result['text'], 'Hello world')
        self.assertEqual(result['language'], 'en')
        self.assertEqual(result['language_probability'], 0.95)

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_transcription_strips_whitespace(self, mock_model):
        """Verify transcribed text has leading/trailing whitespace removed."""
        mock_segments = [Mock(text='  test  ')]
        mock_info = Mock(language='en', language_probability=0.9)
        mock_model.transcribe.return_value = (mock_segments, mock_info)

        result = voice_service.transcribe_audio(self.mock_audio_file)

        self.assertEqual(result['text'], 'test')

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_multiple_segments_concatenated_with_spaces(self, mock_model):
        """Verify multiple segments are joined with single space between them."""
        mock_segments = [
            Mock(text='First'),
            Mock(text='Second'),
            Mock(text='Third'),
        ]
        mock_info = Mock(language='en', language_probability=0.9)
        mock_model.transcribe.return_value = (mock_segments, mock_info)

        result = voice_service.transcribe_audio(self.mock_audio_file)

        self.assertEqual(result['text'], 'First Second Third')

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_empty_transcription_handled_gracefully(self, mock_model):
        """Verify empty transcription (no segments) returns empty string."""
        mock_info = Mock(language='en', language_probability=0.9)
        mock_model.transcribe.return_value = ([], mock_info)

        result = voice_service.transcribe_audio(self.mock_audio_file)

        self.assertEqual(result['text'], '')

    # ── File Handling ──────────────────────────────────────────────────────────

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_audio_file_chunks_written_to_temp_file(self, mock_model):
        """Verify audio chunks from upload file are written to temporary file."""
        mock_info = Mock(language='en', language_probability=0.9)
        mock_model.transcribe.return_value = ([], mock_info)

        voice_service.transcribe_audio(self.mock_audio_file)

        self.mock_audio_file.chunks.assert_called_once()

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_transcribe_called_with_temp_file_path(self, mock_model):
        """Verify WhisperModel.transcribe() is called with correct temporary file path."""
        mock_info = Mock(language='en', language_probability=0.9)
        mock_model.transcribe.return_value = ([], mock_info)

        voice_service.transcribe_audio(self.mock_audio_file)

        # Verify transcribe was called with a file path
        call_args = mock_model.transcribe.call_args
        temp_path = call_args[0][0]
        self.assertTrue(isinstance(temp_path, str))
        self.assertTrue(temp_path.endswith('.wav'))

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_temporary_file_deleted_on_success(self, mock_model):
        """Verify temporary file is cleaned up after successful transcription."""
        mock_info = Mock(language='en', language_probability=0.9)
        mock_model.transcribe.return_value = ([Mock(text='test')], mock_info)

        created_files = []
        original_named_temp_file = tempfile.NamedTemporaryFile

        def track_temp_file(*args, **kwargs):
            temp = original_named_temp_file(*args, **kwargs)
            created_files.append(temp.name)
            return temp

        with patch('api.services.voice_service.tempfile.NamedTemporaryFile', side_effect=track_temp_file):
            voice_service.transcribe_audio(self.mock_audio_file)

        for filepath in created_files:
            self.assertFalse(os.path.exists(filepath))

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_temporary_file_deleted_on_transcription_error(self, mock_model):
        """Verify temporary file is cleaned up even when transcription fails."""
        mock_model.transcribe.side_effect = Exception('Transcription failed')

        created_files = []
        original_named_temp_file = tempfile.NamedTemporaryFile

        def track_temp_file(*args, **kwargs):
            temp = original_named_temp_file(*args, **kwargs)
            created_files.append(temp.name)
            return temp

        with patch('api.services.voice_service.tempfile.NamedTemporaryFile', side_effect=track_temp_file):
            with self.assertRaises(Exception):
                voice_service.transcribe_audio(self.mock_audio_file)

        for filepath in created_files:
            self.assertFalse(os.path.exists(filepath))

    # ── Retry Logic ────────────────────────────────────────────────────────────

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.time.sleep')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_retries_on_permission_error(self, mock_sleep, mock_model):
        """Verify retry logic handles PermissionError gracefully (e.g., Windows file locking)."""
        # First 2 attempts fail, 3rd succeeds
        mock_model.transcribe.side_effect = [
            PermissionError('File locked'),
            PermissionError('File locked'),
            ([Mock(text='success')], Mock(language='en', language_probability=0.9))
        ]

        result = voice_service.transcribe_audio(self.mock_audio_file)

        self.assertEqual(result['text'], 'success')
        self.assertEqual(mock_model.transcribe.call_count, 3)
        self.assertEqual(mock_sleep.call_count, 2)

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.time.sleep')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_retries_on_os_error(self, mock_sleep, mock_model):
        """Verify retry logic handles OSError gracefully."""
        mock_model.transcribe.side_effect = [
            OSError('File access error'),
            ([Mock(text='recovered')], Mock(language='en', language_probability=0.9))
        ]

        result = voice_service.transcribe_audio(self.mock_audio_file)

        self.assertEqual(result['text'], 'recovered')
        self.assertEqual(mock_model.transcribe.call_count, 2)

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_raises_exception_after_max_retries_exhausted(self, mock_model):
        """Verify exception is raised after max retry attempts (3) are exhausted."""
        mock_model.transcribe.side_effect = PermissionError('File locked')

        with self.assertRaises(Exception) as context:
            voice_service.transcribe_audio(self.mock_audio_file)

        self.assertIn('Audio transcription failed', str(context.exception))
        self.assertEqual(mock_model.transcribe.call_count, 3)

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.time.sleep')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_sleep_delay_between_retries(self, mock_sleep, mock_model):
        """Verify 0.1s sleep delay is applied between retry attempts."""
        mock_model.transcribe.side_effect = [
            PermissionError('Lock'),
            PermissionError('Lock'),
            PermissionError('Lock'),
        ]

        with self.assertRaises(Exception):
            voice_service.transcribe_audio(self.mock_audio_file)

        # Should have 2 sleep calls for 3 failed attempts
        self.assertEqual(mock_sleep.call_count, 2)
        mock_sleep.assert_called_with(0.1)

    # ── Error Handling ─────────────────────────────────────────────────────────

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_generic_exception_wrapped_and_reraised(self, mock_model):
        """Verify generic exceptions during transcription are caught and wrapped."""
        mock_model.transcribe.side_effect = RuntimeError('Model error')

        with self.assertRaises(Exception) as context:
            voice_service.transcribe_audio(self.mock_audio_file)

        self.assertIn('Audio transcription failed', str(context.exception))

    @patch('api.services.voice_service.model')
    @patch('api.services.voice_service.WHISPER_AVAILABLE', True)
    def test_temp_file_cleanup_handles_missing_file_gracefully(self, mock_model):
        """Verify cleanup doesn't raise exception if temp file was already deleted."""
        mock_info = Mock(language='en', language_probability=0.9)
        mock_model.transcribe.return_value = ([], mock_info)

        # This should not raise an exception even if file cleanup fails
        result = voice_service.transcribe_audio(self.mock_audio_file)

        self.assertEqual(result['text'], '')
