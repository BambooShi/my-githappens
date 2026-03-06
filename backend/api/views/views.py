from django.contrib.auth import get_user_model
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from ..serializers import CustomTokenObtainPairSerializer, RegisterSerializer
from ..services.upload_service import handle_file_upload
from ..services.voice_service import transcribe_audio

User = get_user_model()

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny, )
    serializer_class = RegisterSerializer

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

@api_view(['POST'])
@permission_classes([AllowAny])
def upload_file(request):
    file = request.FILES.get('file')
    if not file:
        return Response({'error': 'No file uploaded'}, status=400)

    text = handle_file_upload(file)

    return Response({
        'text': text,
    }, status=201)

@api_view(['POST', 'OPTIONS'])
@permission_classes([AllowAny])
def transcribe(request):
    import logging
    logger = logging.getLogger(__name__)
    
    if request.method == 'OPTIONS':
        return Response(status=200)
    
    logger.info(f"Transcribe request received. METHOD: {request.method}")
    logger.info(f"REQUEST.FILES: {request.FILES}")
    logger.info(f"REQUEST.POST: {request.POST}")
    logger.info(f"Content-Type: {request.META.get('CONTENT_TYPE')}")
    logger.info(f"Content-Length: {request.META.get('CONTENT_LENGTH')}")
    
    audio_file = request.FILES.get('audio')
    if not audio_file:
        logger.error("No audio file found in request.FILES")
        return Response({'error': 'No audio file uploaded'}, status=400)

    try:
        logger.info(f"Processing audio file: {audio_file.name}, size: {audio_file.size}")
        result = transcribe_audio(audio_file)
        return Response(result, status=201)
    except Exception as e:
        logger.error(f"Transcription error: {str(e)}", exc_info=True)
        return Response({'error': str(e)}, status=400)