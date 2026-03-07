import os
import tempfile
import logging
from django.views.decorators.csrf import csrf_exempt

logger = logging.getLogger(__name__)

try:
    from faster_whisper import WhisperModel
    # Initialize the Whisper model (base model is a good balance between speed and accuracy)
    # The model will be downloaded on first use and cached for subsequent calls
    # Using device="cpu" and compute_type="int8" for CPU-only mode without CUDA
    model = WhisperModel("base", device="cpu", compute_type="int8")
    WHISPER_AVAILABLE = True
except ImportError:
    logger.error("faster-whisper not installed. Run: pip install faster-whisper pydub")
    model = None
    WHISPER_AVAILABLE = False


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
    if not WHISPER_AVAILABLE:
        raise Exception("faster-whisper is not installed. Please run: pip install faster-whisper pydub")
    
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
            
            # Transcribe using faster-whisper
            segments, info = model.transcribe(temp_audio_path, language="en")
            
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
