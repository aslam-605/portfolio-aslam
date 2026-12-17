from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import ProjectViewSet, ResumeViewSet, SkillViewSet, TimelineEntryViewSet, SiteProfileViewSet, SiteThemeViewSet, SectionSettingsViewSet, ProjectScreenshotViewSet

router = DefaultRouter()
router.register('projects', ProjectViewSet, basename='project')
router.register('skills', SkillViewSet, basename='skill')
router.register('timeline', TimelineEntryViewSet, basename='timeline')
router.register('resumes', ResumeViewSet, basename='resume')
router.register('profile', SiteProfileViewSet, basename='profile')
router.register('theme', SiteThemeViewSet, basename='theme')
router.register('sections', SectionSettingsViewSet, basename='section')
router.register('screenshots', ProjectScreenshotViewSet, basename='screenshot')

urlpatterns = [path('', include(router.urls))]
