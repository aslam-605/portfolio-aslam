from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import ContactMessage


class ContactApiTests(APITestCase):
    def test_contact_submission_is_validated(self):
        response = self.client.post('/api/contact/', {
            'name': 'Visitor',
            'email': 'visitor@example.com',
            'subject': 'Portfolio',
            'message': 'This is a sufficiently detailed test message.',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_public_submission_cannot_set_reviewed(self):
        response = self.client.post('/api/contact/', {
            'name': 'Visitor',
            'email': 'visitor@example.com',
            'message': 'This is a sufficiently detailed test message.',
            'reviewed': True,
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        message = ContactMessage.objects.get()
        self.assertFalse(message.reviewed)

    def test_staff_can_review_contact_message_through_api(self):
        staff = get_user_model().objects.create_superuser(
            username='contact-admin',
            email='contact-admin@example.com',
            password='test-password',
        )
        message = ContactMessage.objects.create(
            name='Visitor',
            email='visitor@example.com',
            message='This is a sufficiently detailed test message.',
        )
        self.client.force_authenticate(user=staff)

        response = self.client.patch(
            f'/api/contact/{message.pk}/',
            {'reviewed': True},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        message.refresh_from_db()
        self.assertTrue(message.reviewed)

    def test_anonymous_contact_submissions_are_rate_limited(self):
        payload = {
            'name': 'Visitor',
            'email': 'visitor@example.com',
            'message': 'This is a sufficiently detailed test message.',
        }
        request_meta = {'REMOTE_ADDR': '198.51.100.42'}

        for _ in range(5):
            response = self.client.post(
                '/api/contact/',
                payload,
                format='json',
                **request_meta,
            )
            self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        limited = self.client.post(
            '/api/contact/',
            payload,
            format='json',
            **request_meta,
        )
        self.assertEqual(limited.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    def test_authenticated_staff_are_not_limited_by_anonymous_throttle(self):
        staff = get_user_model().objects.create_superuser(
            username='contact-throttle-admin',
            email='contact-throttle-admin@example.com',
            password='test-password',
        )
        self.client.force_authenticate(user=staff)
        payload = {
            'name': 'Staff User',
            'email': 'staff@example.com',
            'message': 'This is a sufficiently detailed test message.',
        }

        for _ in range(6):
            response = self.client.post(
                '/api/contact/',
                payload,
                format='json',
            )
            self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_short_message_is_rejected(self):
        response = self.client.post('/api/contact/', {
            'name': 'Visitor',
            'email': 'visitor@example.com',
            'message': 'Short',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
