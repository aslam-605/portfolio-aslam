from django.core.validators import FileExtensionValidator
from django.db import models


class Project(models.Model):
    PREVIEW_MODE_CHOICES = (
        ('live', 'Live website preview'),
        ('image', 'Static image preview'),
        ('video', 'Video preview'),
    )

    title = models.CharField(max_length=160)
    slug = models.SlugField(unique=True)
    subtitle = models.CharField(max_length=240, blank=True)
    category = models.CharField(max_length=120)
    year = models.CharField(max_length=20, blank=True)
    description = models.TextField(blank=True)
    seo_title = models.CharField(max_length=180, blank=True)
    seo_description = models.CharField(max_length=320, blank=True)
    problem = models.TextField(blank=True)
    features = models.JSONField(default=list, blank=True)
    architecture = models.TextField(blank=True)
    stack = models.JSONField(default=list, blank=True)
    accent = models.CharField(max_length=32, default='#5da9ff')
    thumbnail = models.ImageField(upload_to='projects/thumbnails/', blank=True, null=True)
    video_file = models.FileField(
        upload_to='projects/videos/',
        blank=True,
        null=True,
        validators=[FileExtensionValidator(allowed_extensions=('mp4', 'webm', 'mov'))],
    )
    video_url = models.URLField(blank=True)
    github_url = models.URLField(blank=True)
    live_url = models.URLField(blank=True)
    preview_mode = models.CharField(max_length=8, choices=PREVIEW_MODE_CHOICES, default='live')
    featured = models.BooleanField(default=False)
    published = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('display_order', '-featured', '-created_at')

    def __str__(self):
        return self.title


class ProjectScreenshot(models.Model):
    project = models.ForeignKey(Project, related_name='screenshots', on_delete=models.CASCADE)
    image = models.ImageField(upload_to='projects/screenshots/')
    alt_text = models.CharField(max_length=180, blank=True)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ('display_order',)


class Skill(models.Model):
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=100)
    display_order = models.PositiveIntegerField(default=0)
    published = models.BooleanField(default=True)

    class Meta:
        ordering = ('display_order', 'name')

    def __str__(self):
        return f'{self.category}: {self.name}'


class TimelineEntry(models.Model):
    ENTRY_TYPES = (
        ('education', 'Education'),
        ('experience', 'Experience'),
        ('project', 'Project'),
        ('certification', 'Certification'),
    )
    type = models.CharField(max_length=20, choices=ENTRY_TYPES)
    title = models.CharField(max_length=160)
    organization = models.CharField(max_length=160, blank=True)
    location = models.CharField(max_length=160, blank=True)
    start_date = models.CharField(max_length=40)
    end_date = models.CharField(max_length=40, blank=True)
    description = models.TextField(blank=True)
    display_order = models.PositiveIntegerField(default=0)
    published = models.BooleanField(default=True)

    class Meta:
        ordering = ('display_order', '-start_date')

    def __str__(self):
        return self.title


class Resume(models.Model):
    title = models.CharField(max_length=160, default='Curriculum Vitae')
    file = models.FileField(upload_to='resume/')
    published = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)


class SiteProfile(models.Model):
    name = models.CharField(max_length=160, default='Muhammed Aslam')
    professional_identity = models.CharField(max_length=240, blank=True)
    headline = models.CharField(max_length=240, blank=True)
    introduction = models.TextField(blank=True)
    interests = models.JSONField(default=list, blank=True)
    hero_name_primary = models.CharField(max_length=80, default='Muhammed')
    hero_name_secondary = models.CharField(max_length=80, default='Aslam')
    hero_statement = models.TextField(blank=True)
    animated_phrases = models.JSONField(default=list, blank=True)
    hero_roles = models.CharField(max_length=240, blank=True)
    hero_location = models.CharField(max_length=160, blank=True)
    hero_available_text = models.CharField(max_length=160, default='Available for opportunities')
    location = models.CharField(max_length=160, blank=True)
    email = models.EmailField(blank=True)
    github_url = models.URLField(blank=True)
    linkedin_url = models.URLField(blank=True)
    available = models.BooleanField(default=True)
    journey = models.TextField(blank=True)
    approach = models.TextField(blank=True)
    about_title = models.CharField(max_length=240, blank=True)
    about_statement = models.TextField(blank=True)
    contact_statement = models.TextField(blank=True)
    seo_title = models.CharField(max_length=180, blank=True)
    seo_description = models.CharField(max_length=320, blank=True)


class SiteTheme(models.Model):
    background = models.CharField(max_length=32, default='#0B1020')
    charcoal = models.CharField(max_length=32, default='#111A2E')
    paper = models.CharField(max_length=32, default='#F4F6FA')
    silver = models.CharField(max_length=32, default='#A2AEC2')
    accent = models.CharField(max_length=32, default='#48E5E0')
    secondary_accent = models.CharField(max_length=32, default='#B7A5FF')
    highlight = models.CharField(max_length=32, default='#C7F36B')
    card_background = models.CharField(max_length=32, default='#202B43')
    font_sans = models.CharField(max_length=160, default='Space Grotesk')
    font_display = models.CharField(max_length=160, default='Space Grotesk')
    animation_style = models.CharField(
        max_length=24,
        choices=(('cinematic', 'Cinematic'), ('minimal', 'Minimal'), ('expressive', 'Expressive')),
        default='cinematic',
    )
    smooth_scroll = models.BooleanField(default=True)
    cursor_enabled = models.BooleanField(default=True)
    grain_enabled = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)


class SectionSettings(models.Model):
    key = models.CharField(max_length=40, unique=True)
    label = models.CharField(max_length=80)
    eyebrow = models.CharField(max_length=160, blank=True)
    title = models.CharField(max_length=240, blank=True)
    visible = models.BooleanField(default=True)
    published = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)

# Create your models here.
