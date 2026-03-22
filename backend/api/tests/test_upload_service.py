from django.test import SimpleTestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from unittest.mock import patch
from api.services.upload_service import handle_file_upload, validate_file_size

class UploadServiceTests(SimpleTestCase):

    def test_validate_file_size_valid(self):
        """Should pass without error for small files"""
        small_file = SimpleUploadedFile("test.png", b"file_content")
        small_file.size = 100 
        
        try:
            validate_file_size(small_file)
        except ValueError:
            self.fail("validate_file_size raised ValueError unexpectedly!")

    def test_validate_file_size_too_large(self):
        """Should raise ValueError if file exceeds 30MB"""
        large_file = SimpleUploadedFile("huge.pdf", b"too big")
        large_file.size = 31 * 1024 * 1024 
        
        with self.assertRaises(ValueError) as cm:
            validate_file_size(large_file)
        
        self.assertEqual(str(cm.exception), "File exceeds 30MB limit.")

    @patch('api.services.upload_service.extract_text_from_file')
    def test_handle_file_upload_routing(self, mock_ocr):
        """Verify that it validates size and then calls the OCR service"""
        mock_file = SimpleUploadedFile("test.jpg", b"content")
        mock_file.size = 100
        
        mock_ocr.return_value = {"full_name": "JOHN DOE"}
        
        result = handle_file_upload(mock_file, "Government ID")
        
        mock_ocr.assert_called_once_with(mock_file, "Government ID")
        self.assertEqual(result["full_name"], "JOHN DOE")