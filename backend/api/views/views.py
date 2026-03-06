from django.contrib.auth import get_user_model
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.decorators import api_view
from rest_framework.response import Response
from ..serializers import CustomTokenObtainPairSerializer, RegisterSerializer
from ..services.upload_service import handle_file_upload

User = get_user_model()

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny, )
    serializer_class = RegisterSerializer

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

@api_view(['POST'])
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