# Paso 3 de 3: ya que todos los grupos tienen letra, se vuelve obligatoria,
# el nombre deja de ser editable y se crea la regla nueva (grado + letra + turno).
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('gestion', '0014_llenar_letra_de_grupos'),
    ]

    operations = [
        migrations.AlterField(
            model_name='grupo',
            name='letra',
            field=models.CharField(choices=[('A', 'A'), ('B', 'B'), ('C', 'C')], max_length=1),
        ),
        migrations.AlterField(
            model_name='grupo',
            name='nombre',
            field=models.CharField(editable=False, max_length=50),
        ),
        migrations.AddConstraint(
            model_name='grupo',
            constraint=models.UniqueConstraint(fields=('grado', 'letra', 'turno'), name='grupo_grado_letra_turno_unico'),
        ),
    ]
