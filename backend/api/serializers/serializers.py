from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework import serializers
from django.utils import timezone
from api.models import DoctorAvailability

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):
    role = serializers.CharField(required=True)
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('username', 'password', 'email', 'role')
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        # Use create_user so the password gets hashed!
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email'),
            password=validated_data['password'],
            role=validated_data.get('role')
        )
        
        # ===== TEMPORARY: Auto-create DoctorAvailability record =====
        # TODO: Remove this once proper doctor check-in feature is implemented
        # This allows newly registered doctors to appear in nurse's assignment list
        # without requiring manual availability creation.
        # Future implementation: Doctors will check-in via dashboard to create
        # availability records for days they're working.
        if user.role == 'doctor':
            DoctorAvailability.objects.create(
                doctor=user,
                date=timezone.now().date(),
                status='available',
                current_patients=0,
                max_patients=10,   # Default capacity
                specialties=[],    # Empty for now, can be set via admin later
            )
        # ===== END TEMPORARY CODE =====
        
        return user
    

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # The default result (access/refresh tokens)
        data = super().validate(attrs)
        
        # Custom data you want to include
        data['username'] = self.user.username
        
        # Determine role based on your boolean fields
        if self.user.role == 'doctor':
            data['role'] = 'doctor'
        elif self.user.role == 'nurse':
            data['role'] = 'nurse'
        else:
            data['role'] = 'patient'

        return data