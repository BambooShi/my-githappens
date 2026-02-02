from rest_framework.decorators import api_view
from rest_framework.response import Response
from api.models.models import ExampleRecord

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