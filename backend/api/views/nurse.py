"""
Nurse-Related Views
Business logic for nurse-specific features like todo tasks, patient assignments, etc.
"""

from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from ..serializers import NurseTodoTaskSerializer
from ..models import NurseTodoTask


class NurseTodoTaskViewSet(viewsets.ModelViewSet):
    """
    ViewSet (Business Logic) for nurse todo tasks.
    Endpoints:
    - GET /api/nurse/todos/ - List all todos for the logged-in nurse
    - POST /api/nurse/todos/ - Create a new todo for the logged-in nurse
    - GET /api/nurse/todos/{id}/ - Retrieve a specific todo belonging to the nurse
    - PATCH /api/nurse/todos/{id}/ - Update a specific todo belonging to the nurse
    - DELETE /api/nurse/todos/{id}/ - Delete a specific todo belonging to the nurse
    - POST /api/nurse/todos/{id}/toggle_complete/ - Toggle completion status of a todo
    - GET /api/nurse/todos/active/ - List only active (not completed) todos
    - GET /api/nurse/todos/completed/ - List only completed todos
    """
    serializer_class = NurseTodoTaskSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """
        Filter tasks to only show the logged-in nurse's todos.
        """
        user = self.request.user
        if user.role == 'nurse':
            return NurseTodoTask.objects.filter(nurse=user)
        return NurseTodoTask.objects.none()
    
    def perform_create(self, serializer):
        """
        Automatically assign the nurse field to the logged-in user.
        """
        serializer.save(nurse=self.request.user)
    
    def perform_update(self, serializer):
        """
        If task is marked completed, set completed_at timestamp.
        """
        instance = serializer.save()
        if instance.completed and not instance.completed_at:
            instance.completed_at = timezone.now()
            instance.save()
    
    @action(detail=True, methods=['post'])
    def toggle_complete(self, request, pk=None):
        """
        Custom action to toggle task completion status.
        Usage: POST /api/nurse/todos/{id}/toggle_complete/
        """
        task = self.get_object()
        task.completed = not task.completed
        if task.completed:
            task.completed_at = timezone.now()
        else:
            task.completed_at = None
        task.save()
        
        # Return the updated task data after toggling, 
        # serializer turns it into JSON for response
        serializer = self.get_serializer(task)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def active(self, request):
        """
        Get only active (not completed) tasks of this nurse.
        Usage: GET /api/nurse/todos/active/
        """
        active_tasks = self.get_queryset().filter(completed=False)
        serializer = self.get_serializer(active_tasks, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def completed(self, request):
        """
        Get only completed tasks of this nurse.
        Usage: GET /api/nurse/todos/completed/
        """
        completed_tasks = self.get_queryset().filter(completed=True)
        serializer = self.get_serializer(completed_tasks, many=True)
        return Response(serializer.data)