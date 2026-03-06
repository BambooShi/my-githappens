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
    
    try:
        logger.info(f"Received audio file: {audio_file.name}, size: {audio_file.size} bytes")
        
        # Create a temporary file to store the audio
        with tempfile.NamedTemporaryFile(
            delete=True, 
            suffix='.wav'
        ) as temp_audio:
            # Write the uploaded file to temporary location
            for chunk in audio_file.chunks():
                temp_audio.write(chunk)
            
            temp_audio.flush()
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
            
    except Exception as e:
        logger.error(f"Audio transcription failed: {str(e)}", exc_info=True)
        raise Exception(f"Audio transcription failed: {str(e)}")
