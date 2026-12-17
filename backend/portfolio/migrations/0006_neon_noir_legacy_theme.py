from django.db import migrations


def migrate_legacy_theme(apps, schema_editor):
    SiteTheme = apps.get_model('portfolio', 'SiteTheme')
    SiteTheme.objects.filter(
        background='#0a0606',
        charcoal='#cdd6d1',
        paper='#cdd5d0',
        silver='#c7cad1',
        accent='#bbcde2',
        font_sans='Manrope',
        font_display='Manrope',
    ).update(
        background='#0B1020',
        charcoal='#111A2E',
        paper='#F4F6FA',
        silver='#A2AEC2',
        accent='#48E5E0',
        secondary_accent='#B7A5FF',
        highlight='#C7F36B',
        card_background='#202B43',
        font_sans='Space Grotesk',
        font_display='Space Grotesk',
    )


class Migration(migrations.Migration):

    dependencies = [
        ('portfolio', '0005_project_seo_description_project_seo_title_and_more'),
    ]

    operations = [
        migrations.RunPython(migrate_legacy_theme, migrations.RunPython.noop),
    ]
