from rest_framework import serializers

from .models import ContactMessage


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ('id', 'name', 'email', 'subject', 'message', 'created_at', 'reviewed')
        read_only_fields = ('id', 'created_at')

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        fields['reviewed'].read_only = not getattr(user, 'is_staff', False)
        return fields

    def validate_message(self, value):
        if len(value.strip()) < 10:
            raise serializers.ValidationError('Please provide a more detailed message.')
        return value.strip()
