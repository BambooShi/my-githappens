from rest_framework.decorators import api_view
from rest_framework.response import Response
from api.models.models import ExampleRecord
from ..services.upload_service import handle_file_upload

# use http://localhost:8000/api/health/ to check backend status
@api_view(['GET'])
def health_check(request):
    return Response({
        "status": "ok",
        "message": "Backend connected successfully"
    })

# Example usage of data insertion into the database
@api_view(['POST'])
def example_insert(request):
    # Example logic for inserting into database
    record = ExampleRecord.objects.create(
        name=request.data["name"]
    )
    return Response({
        "id": record.id,
        "name": record.name,
        "created_at": record.created_at
    })

# Example usage of data retrieval from the database
@api_view(['GET'])
def example_retrieve(request):
    records = ExampleRecord.objects.all()
    data = [{"id": r.id, "name": r.name, "created_at": r.created_at} for r in records]
    return Response(data)

@api_view(['POST'])
def upload_file(request):
    file = request.FILES.get('file')
    if not file:
        return Response({'error': 'No file uploaded'}, status=400)

    text = handle_file_upload(file)

    return Response({
        'text': text,
    }, status=201)