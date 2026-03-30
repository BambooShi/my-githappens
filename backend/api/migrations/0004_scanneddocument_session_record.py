# Generated migration - add session_record FK to ScannedDocument

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0003_alter_scanneddocument_document_type'),
    ]

    operations = [
        migrations.AddField(
            model_name='scanneddocument',
            name='session_record',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='prescriptions',
                to='api.doctorsessionrecord',
            ),
        ),
    ]
