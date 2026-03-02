from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views.views import RegisterView, upload_file
from .views import NurseTodoTaskViewSet

# Router for ViewSets
router = DefaultRouter()
router.register(r'nurse/todos', NurseTodoTaskViewSet, basename='nurse-todos')

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth_register'),
    path('upload/', upload_file),
    
    # Include all router URLs
    # e.g. /api/nurse/todos/ is now a valid endpoint
    path('', include(router.urls)),
]