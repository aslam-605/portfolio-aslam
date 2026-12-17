from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response

from .authentication import OptionalJWTAuthentication
from .models import Project, Resume, Skill, TimelineEntry, SiteProfile, SiteTheme, SectionSettings, ProjectScreenshot
from .serializers import ProjectSerializer, ProjectScreenshotSerializer, ResumeSerializer, SkillSerializer, TimelineEntrySerializer, SiteProfileSerializer, SiteThemeSerializer, SectionSettingsSerializer


class ProjectViewSet(viewsets.ModelViewSet):
    queryset = Project.objects.all()
    serializer_class = ProjectSerializer
    lookup_field = 'slug'

    def initialize_request(self, request, *args, **kwargs):
        action = self.action_map.get(request.method.lower())
        self._public_read = action in ('list', 'retrieve')
        return super().initialize_request(request, *args, **kwargs)

    def get_authenticators(self):
        if getattr(self, '_public_read', False):
            return [OptionalJWTAuthentication()]
        return super().get_authenticators()

    def get_permissions(self):
        return [AllowAny()] if self.action in ('list', 'retrieve') else [IsAdminUser()]

    def get_queryset(self):
        preview = self.request.query_params.get('preview') == '1'
        if preview and self.request.user.is_staff:
            return Project.objects.all()
        if self.request.user.is_staff:
            return Project.objects.all()
        return Project.objects.filter(published=True)

    @action(detail=False, methods=['get'], permission_classes=[IsAdminUser])
    def overview(self, request):
        return Response({
            'projects': Project.objects.count(),
            'published_projects': Project.objects.filter(published=True).count(),
            'featured_projects': Project.objects.filter(featured=True).count(),
            'skills': Skill.objects.count(),
            'timeline_entries': TimelineEntry.objects.count(),
        })


class SkillViewSet(viewsets.ModelViewSet):
    queryset = Skill.objects.all()
    serializer_class = SkillSerializer

    def get_permissions(self):
        return [AllowAny()] if self.action in ('list', 'retrieve') else [IsAdminUser()]

    def get_queryset(self):
        return Skill.objects.all() if self.request.user.is_staff else Skill.objects.filter(published=True)


class TimelineEntryViewSet(viewsets.ModelViewSet):
    queryset = TimelineEntry.objects.all()
    serializer_class = TimelineEntrySerializer

    def get_permissions(self):
        return [AllowAny()] if self.action in ('list', 'retrieve') else [IsAdminUser()]

    def get_queryset(self):
        return TimelineEntry.objects.all() if self.request.user.is_staff else TimelineEntry.objects.filter(published=True)


class ResumeViewSet(viewsets.ModelViewSet):
    queryset = Resume.objects.all()
    serializer_class = ResumeSerializer

    def get_permissions(self):
        return [IsAdminUser()]

    def get_queryset(self):
        return Resume.objects.all() if self.request.user.is_staff else Resume.objects.filter(published=True)


class SiteProfileViewSet(viewsets.ModelViewSet):
    queryset = SiteProfile.objects.all()
    serializer_class = SiteProfileSerializer
    http_method_names = ('get', 'post', 'patch', 'put')

    def get_permissions(self):
        return [AllowAny()] if self.action == 'list' else [IsAdminUser()]


class SiteThemeViewSet(viewsets.ModelViewSet):
    queryset = SiteTheme.objects.all()
    serializer_class = SiteThemeSerializer
    http_method_names = ('get', 'post', 'patch', 'put')

    def get_permissions(self):
        return [AllowAny()] if self.action == 'list' else [IsAdminUser()]


class SectionSettingsViewSet(viewsets.ModelViewSet):
    queryset = SectionSettings.objects.all()
    serializer_class = SectionSettingsSerializer

    def get_permissions(self):
        return [AllowAny()] if self.action in ('list', 'retrieve') else [IsAdminUser()]

    def get_queryset(self):
        if self.request.user.is_staff:
            return SectionSettings.objects.all()
        return SectionSettings.objects.filter(visible=True, published=True)


class ProjectScreenshotViewSet(viewsets.ModelViewSet):
    queryset = ProjectScreenshot.objects.all()
    serializer_class = ProjectScreenshotSerializer

    def get_permissions(self):
        return [AllowAny()] if self.action in ('list', 'retrieve') else [IsAdminUser()]

    def get_queryset(self):
        queryset = ProjectScreenshot.objects.select_related('project')
        if self.request.user.is_staff:
            return queryset
        return queryset.filter(project__published=True)
