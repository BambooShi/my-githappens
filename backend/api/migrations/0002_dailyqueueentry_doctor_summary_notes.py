from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='dailyqueueentry',
            name='doctor_summary_notes',
            field=models.TextField(
                blank=True,
                default='',
                help_text='Doctor-authored summary notes for this visit (read-only to patient)',
            ),
        ),
    ]
