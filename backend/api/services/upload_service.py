from django.views.decorators.csrf import csrf_exempt
from .ocr_service import extract_text_from_file
# Point this to wherever you installed the .exe in Step 1
tesseract_cmd = config('TESSERACT_CMD', default=None)
if tesseract_cmd:
    pytesseract.pytesseract.tesseract_cmd = tesseract_cmd

MAX_FILE_SIZE = 30 * 1024 * 1024 # aka 30 mb
def validate_file_size(file):
    if file.size > MAX_FILE_SIZE:
        raise ValueError("File exceeds 30MB limit.")

@csrf_exempt
def handle_file_upload(file):
    validate_file_size(file)
    return extract_text_from_file(file)
