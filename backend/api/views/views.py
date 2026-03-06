from django.contrib.auth import get_user_model
from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from ..serializers.serializers import CustomTokenObtainPairSerializer, RegisterSerializer
from ..services.upload_service import handle_file_upload

User = get_user_model()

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

@api_view(['POST'])
def upload_file(request):
    file = request.FILES.get('file')
    if not file:
        return Response({'error': 'No file uploaded'}, status=400)

    text = handle_file_upload(file)

    return Response({
        'text': text,
    }, status=201)
    
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_current_user(request):
    user = request.user
    # Return the user ID and their associated patient profile ID
    return Response({
        'user_id': user.id,
        'username': user.username,
        'role': user.role,
    })