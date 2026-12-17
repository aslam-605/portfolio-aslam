from urllib.parse import urlsplit

from rest_framework import serializers

from .models import Project, ProjectScreenshot, Resume, Skill, TimelineEntry, SiteProfile, SiteTheme, SectionSettings


class ProjectScreenshotSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectScreenshot
        fields = ('id', 'project', 'image', 'alt_text', 'display_order')


class ProjectSerializer(serializers.ModelSerializer):
    screenshots = ProjectScreenshotSerializer(many=True, read_only=True)

    class Meta:
        model = Project
        fields = (
            'id', 'title', 'slug', 'subtitle', 'category', 'year', 'description', 'seo_title', 'seo_description',
            'problem', 'features', 'architecture', 'stack', 'accent', 'thumbnail', 'video_file',
            'video_url', 'github_url', 'live_url', 'preview_mode', 'featured', 'published',
            'display_order', 'screenshots', 'created_at', 'updated_at',
        )

    def validate_live_url(self, value):
        if not value:
            return value

        parsed = urlsplit(value)
        if parsed.scheme not in ('http', 'https') or not parsed.hostname:
            raise serializers.ValidationError('Use a valid HTTP or HTTPS deployment URL.')
        if parsed.username or parsed.password:
            raise serializers.ValidationError('Deployment URLs must not contain embedded credentials.')
        return value


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = ('id', 'name', 'category', 'display_order', 'published')


class TimelineEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = TimelineEntry
        fields = ('id', 'type', 'title', 'organization', 'location', 'start_date', 'end_date', 'description', 'display_order', 'published')


class ResumeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resume
        fields = ('id', 'title', 'file', 'published', 'updated_at')


class SiteProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteProfile
        fields = '__all__'


class SiteThemeSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteTheme
        fields = '__all__'


class SectionSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SectionSettings
        fields = '__all__'
