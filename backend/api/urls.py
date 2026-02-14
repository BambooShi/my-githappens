from django.urls import path
from .views.views import RegisterView
from .views.views import upload_file

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth_register'),
    path('upload/', upload_file)
]