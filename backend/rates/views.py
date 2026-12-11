"""Task 02 - CRUD API views."""
from rest_framework import viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser

from .models import MIProductRate
from .serializers import MIProductRateSerializer


class MIProductRateViewSet(viewsets.ModelViewSet):
    """
    list / create / retrieve / update / partial_update / destroy.
    MultiPartParser enables multipart/form-data so files can be uploaded.
    """
    queryset = MIProductRate.objects.all()
    serializer_class = MIProductRateSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def perform_destroy(self, instance):
        # Remove the physical file too, so deleted rows don't leave orphans on disk.
        if instance.attachment:
            instance.attachment.delete(save=False)
        instance.delete()
