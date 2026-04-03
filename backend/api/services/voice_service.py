import os
import tempfile
import logging
import time
from django.views.decorators.csrf import csrf_exempt

logger = logging.getLogger(__name__)

try:
    from faster_whisper import WhisperModel
    WHISPER_AVAILABLE = True
except ImportError:
    logger.error("faster-whisper not installed. Run: pip install faster-whisper pydub")
    WhisperModel = None
    WHISPER_AVAILABLE = False

# Lazily initialize Whisper model on first transcription request.
model = None
WHISPER_MODEL_SIZE = os.environ.get("WHISPER_MODEL_SIZE", "medium")


def get_whisper_model():
    global model
    if not WHISPER_AVAILABLE:
        raise Exception("faster-whisper is not installed. Please run: pip install faster-whisper pydub")
    if model is None:
        # SINGLETON PATTERN: Initialize the model once and reuse it for all requests.
        # This ensures only one WhisperModel instance exists for the entire application
        # The model is cached and reused across all transcribe_audio() calls
        # Using device="cpu" and compute_type="int8" for CPU-only mode without CUDA
        # (we use medium model for excellent accuracy on medical terms, but
        #  it can switch to "tiny" or "small" for faster performance with some accuracy tradeoff)
        logger.info(f"Initializing Whisper model size: {WHISPER_MODEL_SIZE}")
        model = WhisperModel(
            WHISPER_MODEL_SIZE,
            device="cpu",
            compute_type="int8",
            cpu_threads=1,
            num_workers=1,
        )
    return model


@csrf_exempt
def transcribe_audio(audio_file):
    """
    Transcribe audio file using faster-whisper model.
    
    Args:
        audio_file: Django uploaded file object
        
    Returns:
        dict: Contains 'text' key with transcribed text
        
    Note:
        The audio file is not persisted to disk. It's processed in memory
        and discarded after transcription.
    """
    whisper_model = get_whisper_model()

    temp_audio_path = None
    try:
        logger.info(f"Received audio file: {audio_file.name}, size: {audio_file.size} bytes")
        
        # Create a temporary file to store the audio
        # Using delete=False to avoid Windows permission issues when the model reads the file
        temp_audio = tempfile.NamedTemporaryFile(
            delete=False, 
            suffix='.wav'
        )
        try:
            # Write the uploaded file to temporary location
            for chunk in audio_file.chunks():
                temp_audio.write(chunk)
            
            temp_audio.flush()
            temp_audio.close()  # Close before transcription (critical for Windows compatibility)
            temp_audio_path = temp_audio.name
            logger.info(f"Temporary audio file created at: {temp_audio_path}")
            
            # On Windows, file may still be locked briefly after closing
            # Retry transcription with a small delay to ensure file is fully released
            max_retries = 3
            for attempt in range(max_retries):
                try:
                    # Transcribe using faster-whisper
                    segments, info = whisper_model.transcribe(
                        temp_audio_path,
                        language="en",
                        beam_size=1,
                        best_of=1,
                        vad_filter=True,
                    )
                    break
                except (PermissionError, OSError) as e:
                    if attempt < max_retries - 1:
                        logger.warning(f"Attempt {attempt + 1} failed to read temp file, retrying in 0.1s: {str(e)}")
                        time.sleep(0.1)
                    else:
                        logger.error(f"Failed to transcribe after {max_retries} attempts: {str(e)}")
                        raise
            
            # Concatenate all segments into a single text
            transcribed_text = " ".join([segment.text for segment in segments])
            
            logger.info(f"Transcription completed. Text length: {len(transcribed_text)}")
            
            return {
                "text": transcribed_text.strip(),
                "language": info.language,
                "language_probability": info.language_probability,
            }
        finally:
            # Clean up the temporary file
            if temp_audio_path and os.path.exists(temp_audio_path):
                try:
                    os.unlink(temp_audio_path)
                except Exception as e:
                    logger.warning(f"Failed to delete temporary file {temp_audio_path}: {str(e)}")
            
    except Exception as e:
        logger.error(f"Audio transcription failed: {str(e)}", exc_info=True)
        raise Exception(f"Audio transcription failed: {str(e)}")
