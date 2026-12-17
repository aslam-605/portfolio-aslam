from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.throttling import AnonRateThrottle

from .models import ContactMessage
from .serializers import ContactMessageSerializer


class ContactSubmissionThrottle(AnonRateThrottle):
    scope = 'contact_submission'


class ContactMessageViewSet(viewsets.ModelViewSet):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    throttle_classes = (ContactSubmissionThrottle,)

    def get_permissions(self):
        return [AllowAny()] if self.action == 'create' else [IsAdminUser()]
