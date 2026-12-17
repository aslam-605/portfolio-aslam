from django.contrib import admin

from .models import Project, ProjectScreenshot, Resume, Skill, TimelineEntry, SiteProfile, SiteTheme, SectionSettings

admin.site.register(Project)
admin.site.register(ProjectScreenshot)
admin.site.register(Skill)
admin.site.register(TimelineEntry)
admin.site.register(Resume)
admin.site.register(SiteProfile)
admin.site.register(SiteTheme)
admin.site.register(SectionSettings)

# Register your models here.
