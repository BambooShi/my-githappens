from django.urls import path
from .views.views import health_check
from .views.views import upload_file

urlpatterns = [
    path('healthcheck/', health_check),
    path('upload/', upload_file)
]