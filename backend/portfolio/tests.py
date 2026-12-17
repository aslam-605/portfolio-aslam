from django.contrib.auth.models import User
from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Project, ProjectScreenshot, Resume, SiteProfile


class PortfolioApiTests(APITestCase):
    def setUp(self):
        self.published = Project.objects.create(
            title='Published Project',
            slug='published-project',
            category='AI',
            published=True,
        )
        self.draft = Project.objects.create(
            title='Draft Project',
            slug='draft-project',
            category='AI',
            published=False,
        )
        SiteProfile.objects.create(name='Test User')
        self.staff = User.objects.create_superuser(
            username='qa-admin',
            email='qa@example.com',
            password='qa-password-strong',
        )

    def test_health_endpoint_returns_versioned_status(self):
        response = self.client.get('/api/health/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), {'status': 'ok', 'version': 'v1'})

    def test_public_list_excludes_drafts(self):
        response = self.client.get('/api/projects/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        slugs = [item['slug'] for item in response.json()]
        self.assertIn('published-project', slugs)
        self.assertNotIn('draft-project', slugs)

    def test_public_project_detail_loads_without_access_token(self):
        response = self.client.get('/api/projects/published-project/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()['slug'], 'published-project')

    def test_public_project_detail_ignores_invalid_optional_access_token(self):
        response = self.client.get(
            '/api/projects/published-project/',
            HTTP_AUTHORIZATION='Bearer invalid-optional-token',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()['slug'], 'published-project')

    def test_public_screenshots_and_project_relations_exclude_drafts(self):
        published_screenshot = ProjectScreenshot.objects.create(
            project=self.published,
            image='projects/screenshots/published.png',
            alt_text='Published screenshot',
        )
        draft_screenshot = ProjectScreenshot.objects.create(
            project=self.draft,
            image='projects/screenshots/draft-only.png',
            alt_text='Draft screenshot',
        )
        ordinary_user = User.objects.create_user(
            username='screenshot-reader',
            password='screenshot-reader-password',
        )

        for user in (None, ordinary_user):
            self.client.force_authenticate(user=user)
            listed = self.client.get('/api/screenshots/')

            self.assertEqual(listed.status_code, status.HTTP_200_OK)
            listed_ids = {item['id'] for item in listed.data}
            self.assertIn(published_screenshot.pk, listed_ids)
            self.assertNotIn(draft_screenshot.pk, listed_ids)
            self.assertNotIn('draft-only.png', str(listed.data))
            self.assertNotIn('X-Amz-Signature', str(listed.data))

            filtered = self.client.get(
                f'/api/screenshots/?project={self.draft.pk}',
            )
            self.assertEqual(filtered.status_code, status.HTTP_200_OK)
            self.assertNotIn(draft_screenshot.pk, {item['id'] for item in filtered.data})
            self.assertNotIn('draft-only.png', str(filtered.data))

            draft_detail = self.client.get(
                f'/api/screenshots/{draft_screenshot.pk}/',
            )
            self.assertEqual(draft_detail.status_code, status.HTTP_404_NOT_FOUND)
            self.assertNotIn('draft-only.png', str(draft_detail.data))
            self.assertNotIn('X-Amz-Signature', str(draft_detail.data))

            published_detail = self.client.get(
                f'/api/screenshots/{published_screenshot.pk}/',
            )
            self.assertEqual(published_detail.status_code, status.HTTP_200_OK)
            self.assertEqual(
                published_detail.data['image'],
                'http://testserver/media/projects/screenshots/published.png',
            )

            published_project = self.client.get('/api/projects/published-project/')
            self.assertEqual(published_project.status_code, status.HTTP_200_OK)
            self.assertEqual(
                [item['id'] for item in published_project.data['screenshots']],
                [published_screenshot.pk],
            )
            draft_project = self.client.get('/api/projects/draft-project/')
            self.assertEqual(draft_project.status_code, status.HTTP_404_NOT_FOUND)

        self.client.force_authenticate(user=None)

    def test_staff_can_manage_screenshots_for_draft_projects(self):
        draft_screenshot = ProjectScreenshot.objects.create(
            project=self.draft,
            image='projects/screenshots/staff-draft.png',
            alt_text='Before update',
        )
        self.client.force_authenticate(user=self.staff)

        listed = self.client.get('/api/screenshots/')
        self.assertEqual(listed.status_code, status.HTTP_200_OK)
        self.assertIn(draft_screenshot.pk, {item['id'] for item in listed.data})

        detail_url = f'/api/screenshots/{draft_screenshot.pk}/'
        detail = self.client.get(detail_url)
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertEqual(
            detail.data['image'],
            'http://testserver/media/projects/screenshots/staff-draft.png',
        )

        updated = self.client.patch(
            detail_url,
            {'alt_text': 'Updated by staff'},
            format='json',
        )
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        self.assertEqual(updated.data['alt_text'], 'Updated by staff')

        create = self.client.post(
            '/api/screenshots/',
            {'project': self.draft.pk, 'alt_text': 'No file attached'},
            format='json',
        )
        self.assertEqual(create.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('image', create.data)
        self.assertEqual(
            self.client.delete(detail_url).status_code,
            status.HTTP_204_NO_CONTENT,
        )

    def test_protected_project_overview_still_requires_valid_authentication(self):
        unauthenticated = self.client.get('/api/projects/overview/')
        self.assertEqual(unauthenticated.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.credentials(HTTP_AUTHORIZATION='Bearer invalid-optional-token')
        invalid_token = self.client.get('/api/projects/overview/')
        self.assertEqual(invalid_token.status_code, status.HTTP_401_UNAUTHORIZED)

        login = self.client.post('/api/auth/login/', {
            'username': 'qa-admin',
            'password': 'qa-password-strong',
        }, format='json')
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}")
        authenticated = self.client.get('/api/projects/overview/')
        self.assertEqual(authenticated.status_code, status.HTTP_200_OK)

    def test_public_profile_is_available(self):
        response = self.client.get('/api/profile/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_project_mutation_requires_staff(self):
        response = self.client.post('/api/projects/', {
            'title': 'Unauthorized',
            'slug': 'unauthorized',
            'category': 'Test',
        }, format='json')
        self.assertIn(response.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))

    def test_staff_can_preview_draft_project(self):
        login = self.client.post('/api/auth/login/', {
            'username': 'qa-admin',
            'password': 'qa-password-strong',
        }, format='json')
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}")
        response = self.client.get('/api/projects/draft-project/?preview=1')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_staff_can_create_and_update_project(self):
        login = self.client.post('/api/auth/login/', {
            'username': 'qa-admin',
            'password': 'qa-password-strong',
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}")
        created = self.client.post('/api/projects/', {
            'title': 'CMS Project',
            'slug': 'cms-project',
            'category': 'Web',
            'stack': ['React', 'Django'],
            'published': True,
            'featured': True,
        }, format='json')
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        updated = self.client.patch('/api/projects/cms-project/', {
            'description': 'Edited from the CMS',
        }, format='json')
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        self.assertEqual(updated.json()['description'], 'Edited from the CMS')

    def test_seed_configures_quantedge_live_preview_url(self):
        call_command('seed_portfolio', verbosity=0)

        response = self.client.get('/api/projects/quantedge-ai/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.json()['live_url'],
            'https://quantedge-ai-4cszqfdukxpb6v8dvae8yp.streamlit.app/AI_Predictions',
        )
        self.assertEqual(response.json()['preview_mode'], 'live')

    def test_project_preview_mode_and_live_url_are_publicly_serialized(self):
        self.published.live_url = 'https://demo.example.com/'
        self.published.preview_mode = 'live'
        self.published.save()

        response = self.client.get('/api/projects/published-project/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()['live_url'], 'https://demo.example.com/')
        self.assertEqual(response.json()['preview_mode'], 'live')

    def test_live_deployment_url_rejects_embedded_credentials(self):
        login = self.client.post('/api/auth/login/', {
            'username': 'qa-admin',
            'password': 'qa-password-strong',
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}")

        response = self.client.patch('/api/projects/published-project/', {
            'live_url': 'https://user:secret@example.com/',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('live_url', response.json())

    def test_project_preview_mode_rejects_unknown_values(self):
        login = self.client.post('/api/auth/login/', {
            'username': 'qa-admin',
            'password': 'qa-password-strong',
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}")

        response = self.client.patch('/api/projects/published-project/', {
            'preview_mode': 'external',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('preview_mode', response.json())

    def test_resume_endpoints_hide_file_urls_from_non_staff_users(self):
        resume = Resume.objects.create(
            title='Private Resume',
            file='resume/private-resume.pdf',
            published=True,
        )
        ordinary_user = User.objects.create_user(
            username='ordinary-user',
            password='ordinary-user-password',
        )
        detail_url = f'/api/resumes/{resume.pk}/'
        requests = (
            ('get', '/api/resumes/', None),
            ('get', detail_url, None),
            ('post', '/api/resumes/', {'title': 'Unauthorized Resume'}),
            ('patch', detail_url, {'title': 'Changed by unauthorized user'}),
            ('delete', detail_url, None),
        )

        for user, expected_status in ((None, status.HTTP_401_UNAUTHORIZED), (ordinary_user, status.HTTP_403_FORBIDDEN)):
            self.client.force_authenticate(user=user)
            for method, url, data in requests:
                request = getattr(self.client, method)
                response = request(url, data, format='json') if data is not None else request(url)

                self.assertEqual(response.status_code, expected_status)
                response_body = str(response.data)
                self.assertNotIn('private-resume.pdf', response_body)
                self.assertNotIn('X-Amz-Signature', response_body)

        resume.refresh_from_db()
        self.assertEqual(resume.title, 'Private Resume')
        self.assertTrue(Resume.objects.filter(pk=resume.pk).exists())
        self.client.force_authenticate(user=None)

    def test_staff_can_manage_resumes_without_uploading_during_test(self):
        resume = Resume.objects.create(
            title='Staff Resume',
            file='resume/staff-resume.pdf',
            published=True,
        )
        detail_url = f'/api/resumes/{resume.pk}/'
        self.client.force_authenticate(user=self.staff)

        self.assertEqual(self.client.get('/api/resumes/').status_code, status.HTTP_200_OK)
        detail = self.client.get(detail_url)
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertEqual(
            detail.data['file'],
            'http://testserver/media/resume/staff-resume.pdf',
        )

        create = self.client.post('/api/resumes/', {'title': 'New Resume'}, format='json')
        self.assertEqual(create.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('file', create.data)

        update = self.client.patch(detail_url, {'title': 'Updated Resume'}, format='json')
        self.assertEqual(update.status_code, status.HTTP_200_OK)
        self.assertEqual(update.data['title'], 'Updated Resume')
        self.assertEqual(self.client.delete(detail_url).status_code, status.HTTP_204_NO_CONTENT)
