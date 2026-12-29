# Paso 1 de 3: quitar la regla vieja (nombre + turno) y agregar el campo letra.
# La letra empieza vacía (null=True) porque los grupos que ya existen todavía no la tienen.
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('gestion', '0012_grupo_nombre_turno_unico'),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name='grupo',
            name='grupo_nombre_turno_unico',
        ),
        migrations.AddField(
            model_name='grupo',
            name='letra',
            field=models.CharField(choices=[('A', 'A'), ('B', 'B'), ('C', 'C')], max_length=1, null=True),
        ),
    ]
