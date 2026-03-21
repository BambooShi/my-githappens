from django.contrib.auth import get_user_model
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.exceptions import NotFound
from ..models import PatientDirectoryEntry
from ..serializers import (
    PatientDirectoryEntrySerializer,
    PatientLookupSerializer,
)
from ..serializers.serializers import CustomTokenObtainPairSerializer, RegisterSerializer
from ..services.upload_service import handle_file_upload
from ..services.voice_service import transcribe_audio
from ..services.medical_postprocessor import post_process_transcription, apply_suggestions
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.core.mail import send_mail
from django.template.loader import render_to_string
from rest_framework_simplejwt.views import TokenObtainPairView

User = get_user_model()


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_current_user(request):
    user = request.user
    return Response(
        {
            'user_id': user.id,
            'username': user.username,
            'role': user.role,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
        }
    )

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny, )
    serializer_class = RegisterSerializer

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_patient_id(request):
    user = request.user
    try:
        if user.role == 'patient':
            return Response({
                'patient_id': user.id,
                'first_name': user.first_name,
                'last_name': user.last_name
                })
        elif user.role == 'nurse':
            # Get the 'username' from the URL (e.g., /api/patient-id/?username=test4)
            target_username = request.query_params.get('username')
            
            if not target_username:
                return Response({'error': 'Username parameter is required'}, status=400)
                
            try:
                target_user = User.objects.get(username=target_username, role='patient')
                return Response({
                    'patient_id': target_user.id,
                    'first_name': target_user.first_name,
                    'last_name': target_user.last_name
                    })
            except User.DoesNotExist:
                return Response({'error': 'Patient not found'}, status=404)
    except Exception as e:
        return Response({'error': 'Patient profile not found'}, status=404)


class PatientDirectoryEntryListCreateView(generics.ListCreateAPIView):
    queryset = PatientDirectoryEntry.objects.select_related('patient').all()
    serializer_class = PatientDirectoryEntrySerializer
    permission_classes = (AllowAny,)


class PatientDirectoryEntryRetrieveUpdateView(generics.RetrieveUpdateAPIView):
    queryset = PatientDirectoryEntry.objects.select_related('patient').all()
    serializer_class = PatientDirectoryEntrySerializer
    permission_classes = (AllowAny,)


class PatientLookupByUsernameView(generics.GenericAPIView):
    serializer_class = PatientLookupSerializer
    permission_classes = (AllowAny,)

    def get(self, request, username):
        try:
            patient = User.objects.get(username=username, role='patient')
        except User.DoesNotExist as exc:
            raise NotFound('Patient username not found.') from exc

        serializer = self.get_serializer(patient)
        return Response(serializer.data)

@api_view(['POST'])
@permission_classes([AllowAny])
def upload_file(request):
    file = request.FILES.get('file')
    file_type = request.POST.get('fileType') 
    if not file:
        return Response({'error': 'No file uploaded'}, status=400)
    
    try:
        text = handle_file_upload(file, file_type)
    except ValueError as e:
        return Response({'error': str(e)}, status=400)
   
   ## this will change.....!!!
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

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def process_transcription(request):
    """
    Post-process transcribed text to identify and suggest corrections for medical terms.
    Returns original text and suggestions for user review - no auto-correction applied.
    
    Request body:
    {
        "text": "The patient is currently prescribed River Oxaban for atrial fibrillation."
    }
    
    Response:
    {
        "original_text": "...",
        "suggestions": {
            "medications": [...],
            "conditions": [...],
            "terms": [...]
        }
    }
    """
    import logging
    logger = logging.getLogger(__name__)
    
    try:
        transcribed_text = request.data.get('text')
        if not transcribed_text:
            return Response(
                {'error': 'No text provided for processing'},
                status=400
            )
        
        # Post-process the transcription
        result = post_process_transcription(transcribed_text)
        return Response(result, status=200)
        
    except Exception as e:
        logger.error(f"Transcription processing error: {str(e)}", exc_info=True)
        return Response({'error': str(e)}, status=400)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def apply_transcription_corrections(request):
    """
    Apply user-selected corrections to transcribed text.
    
    Request body:
    {
        "text": "Original transcribed text...",
        "corrections": {
            "River Oxaban": "Rivaroxaban",
            "A Trial Fibrillation": "Atrial Fibrillation"
        }
    }
    
    Response:
    {
        "original_text": "...",
        "corrected_text": "...",
        "corrections_applied": {...}
    }
    """
    import logging
    logger = logging.getLogger(__name__)
    
    try:
        original_text = request.data.get('text')
        corrections = request.data.get('corrections', {})
        
        if not original_text:
            return Response(
                {'error': 'No text provided for correction'},
                status=400
            )
        
        # Apply the corrections
        corrected_text = apply_suggestions(original_text, corrections)
        
        return Response({
            'original_text': original_text,
            'corrected_text': corrected_text,
            'corrections_applied': corrections
        }, status=200)
        
    except Exception as e:
        logger.error(f"Correction application error: {str(e)}", exc_info=True)
        return Response({'error': str(e)}, status=400)

class PasswordResetConfirmView(APIView):
    def post(self, request, uidb64, token):
        try:
            # 1. Decode the user ID
            uid = urlsafe_base64_decode(uidb64).decode()
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None

        # 2. Check if the token is valid for this specific user
        if user is not None and default_token_generator.check_token(user, token):
            new_password = request.data.get('password')
            user.set_password(new_password) # This also hashes the password
            user.save()
            return Response({"message": "Password reset successful"}, status=status.HTTP_200_OK)
        
        return Response({"error": "Invalid or expired token"}, status=status.HTTP_400_BAD_REQUEST)
    
class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        try:
            user = User.objects.get(email=email)
            
            # 1. Generate secure tokens
            token = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            
            # 2. Build the link for the React Frontend
            # In production, replace localhost:3000 with your actual domain
            reset_link = f"http://localhost:3000/reset-password/{uid}/{token}/"

            # 3. Send the email
            # You can use render_to_string if you have a complex template, 
            # or just a simple string for testing:
            subject = "Password Reset Request"
            message = f"Click the link below to reset your password:\n\n{reset_link}"
            
            send_mail(
                subject,
                message,
                'noreply@medicalhub.com', # From email
                [email],                  # To email
                fail_silently=False,
            )

            return Response({"message": "Password reset link sent."}, status=status.HTTP_200_OK)
            
        except User.DoesNotExist:
            # Security Tip: Still return 200 so hackers can't "fish" for valid emails
            return Response({"message": "Password reset link sent if the email exists."}, status=status.HTTP_200_OK)
