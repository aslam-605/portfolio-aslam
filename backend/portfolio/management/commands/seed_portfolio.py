import os

from django.core.management.base import BaseCommand
from django.contrib.auth.models import User

from portfolio.models import Project, Skill, TimelineEntry, SiteProfile, SiteTheme, SectionSettings


class Command(BaseCommand):
    help = 'Seed the portfolio with editable default content'

    def handle(self, *args, **options):
        if not User.objects.filter(is_superuser=True).exists():
            username = os.getenv('DJANGO_SUPERUSER_USERNAME')
            password = os.getenv('DJANGO_SUPERUSER_PASSWORD')
            email = os.getenv('DJANGO_SUPERUSER_EMAIL', 'admin@example.com')
            if username and password:
                User.objects.create_superuser(username=username, email=email, password=password)

        SiteProfile.objects.update_or_create(
            id=SiteProfile.objects.first().id if SiteProfile.objects.exists() else None,
            defaults={
                'name': 'Muhammed Aslam',
                'professional_identity': 'Software Developer | AI/ML Enthusiast | Full-Stack Developer | Creative Technologist',
                'headline': 'Building Intelligent Digital Experiences.',
                'introduction': "I'm Muhammed Aslam — a software developer passionate about building intelligent applications, AI-powered products and meaningful digital experiences.",
                'location': 'Karnataka, India',
                'email': '',
                'available': True,
                'hero_name_primary': 'Muhammed',
                'hero_name_secondary': 'Aslam',
                'hero_statement': 'I build intelligent applications, AI-powered products and meaningful digital experiences.',
                'animated_phrases': ['Software developer', 'AI/ML enthusiast', 'Creative technologist'],
                'hero_roles': 'Software Developer · AI/ML Enthusiast · Creative Technologist',
                'hero_location': 'Karnataka, India',
                'hero_available_text': 'Available for opportunities',
                'approach': 'I enjoy turning complex ideas into focused, useful software that feels clear to use.',
                'about_statement': 'My interests span full-stack development, artificial intelligence and human-centered technology. I work across React, Django and Python, combining practical engineering with strong attention to product detail.',
                'contact_statement': 'I’m open to opportunities, collaborations and conversations around thoughtful software products.',
                'seo_title': 'Muhammed Aslam — Creative Technology & Software',
                'seo_description': 'Software developer exploring intelligent applications, AI products and meaningful digital experiences.',
            }
        )
        if not SiteTheme.objects.exists():
            SiteTheme.objects.create()

        for order, (key, label) in enumerate([
            ('hero', 'Hero'),
            ('work', 'Selected work'),
            ('about', 'About'),
            ('skills', 'Skills'),
            ('education', 'Education'),
            ('experience', 'Experience'),
            ('resume', 'Resume'),
            ('contact', 'Contact'),
        ]):
            SectionSettings.objects.update_or_create(
                key=key,
                defaults={'label': label, 'visible': True, 'published': True, 'display_order': order},
            )

        projects = [
            ('careerpilot-ai', 'CareerPilot AI', 'AI-powered career and resume assistance platform.', 'AI Product', ['React', 'Vite', 'Django REST Framework', 'MySQL', 'AI']),
            ('quantedge-ai', 'QuantEdge AI', 'AI-powered Indian stock market analysis and paper trading application.', 'Fintech / ML', ['Python', 'Streamlit', 'Machine Learning', 'Plotly', 'Ollama']),
            ('bci-home-automation', 'BCI-Enabled Home Automation', 'Brain-computer-interface-based home automation using DIY EEG.', 'BCI / IoT', ['DIY EEG', 'Python', 'Machine Learning', 'IoT']),
            ('gesture-smart-home', 'Gesture-Controlled Smart Home Automation', 'Computer vision and hand gesture-based home automation.', 'Computer Vision', ['Python', 'OpenCV', 'MediaPipe', 'Arduino']),
            ('cybersecurity-threat-analysis', 'Cybersecurity Threat Analysis', 'Machine learning-based cybersecurity threat detection and data analysis.', 'Cybersecurity', ['Python', 'Scikit-learn', 'Pandas', 'NumPy']),
            ('event-management-system', 'Event Management System', 'Event management application.', 'Full-Stack Web', ['PHP', 'MySQL', 'HTML', 'CSS', 'JavaScript']),
        ]
        for order, (slug, title, description, category, stack) in enumerate(projects):
            defaults = {
                'title': title,
                'subtitle': description,
                'category': category,
                'year': '2026',
                'description': description,
                'stack': stack,
                'featured': order < 3,
                'published': True,
                'display_order': order,
            }
            if slug == 'quantedge-ai':
                defaults.update({
                    'live_url': 'https://quantedge-ai-4cszqfdukxpb6v8dvae8yp.streamlit.app/AI_Predictions',
                    'preview_mode': 'live',
                })
            Project.objects.update_or_create(slug=slug, defaults=defaults)

        skills = [
            ('Programming Languages', 'Python'), ('Programming Languages', 'JavaScript'),
            ('Frontend Development', 'React.js'), ('Frontend Development', 'HTML5'), ('Frontend Development', 'CSS3'),
            ('Backend Development', 'Django'), ('Backend Development', 'Django REST Framework'),
            ('AI / Machine Learning', 'Machine Learning'), ('AI / Machine Learning', 'Deep Learning Fundamentals'),
            ('AI / Machine Learning', 'Generative AI'), ('AI / Machine Learning', 'LLMs'),
            ('AI / Machine Learning', 'Scikit-learn'), ('AI / Machine Learning', 'Pandas'), ('AI / Machine Learning', 'NumPy'),
            ('Tools and Platforms', 'Git and GitHub'), ('Tools and Platforms', 'Arduino and IoT'),
        ]
        for order, (category, name) in enumerate(skills):
            Skill.objects.update_or_create(category=category, name=name, defaults={'display_order': order, 'published': True})

        TimelineEntry.objects.get_or_create(
            type='education',
            title='BE in Computer Science and Engineering',
            defaults={'organization': 'Computer Science and Engineering', 'start_date': '2022', 'end_date': '2026', 'published': True},
        )

        self.stdout.write(self.style.SUCCESS('Portfolio seed completed.'))
