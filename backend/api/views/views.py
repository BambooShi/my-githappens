from django.contrib.auth import get_user_model
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework.exceptions import NotFound
from ..models import PatientDirectoryEntry
from ..serializers import (
    PatientDirectoryEntrySerializer,
    PatientLookupSerializer,
)
from ..serializers.serializers import CustomTokenObtainPairSerializer, RegisterSerializer
from ..services.upload_service import handle_file_upload

User = get_user_model()

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny, )
    serializer_class = RegisterSerializer

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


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
def upload_file(request):
    file = request.FILES.get('file')
    if not file:
        return Response({'error': 'No file uploaded'}, status=400)

    text = handle_file_upload(file)

    return Response({
        'text': text,
    }, status=201)