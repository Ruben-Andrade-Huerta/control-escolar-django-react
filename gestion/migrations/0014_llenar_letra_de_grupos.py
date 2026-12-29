# Paso 2 de 3: llenar la letra de los grupos que ya existen, a partir de su nombre.
# "Grupo 5A" (grado 5) → letra "A" y nombre "5°A".
# Va en su propia migración porque PostgreSQL no permite cambiar datos y la estructura
# de la tabla en el mismo paso cuando hay llaves foráneas que apuntan a ella.
from django.db import migrations


def separar_grado_y_letra(texto):
    # Copia de la función de models.py: una migración no debe depender del código actual,
    # porque ese código puede cambiar en el futuro y romper migraciones viejas.
    limpio = texto.upper()
    limpio = limpio.replace("GRUPO", "")
    limpio = limpio.replace("°", "")
    limpio = limpio.replace(" ", "")

    if len(limpio) != 2:
        return None

    numero = limpio[0]
    letra = limpio[1]
    if not numero.isdigit():
        return None

    return int(numero), letra


def llenar_letra(apps, schema_editor):
    Grupo = apps.get_model('gestion', 'Grupo')

    for grupo in Grupo.objects.all():
        resultado = separar_grado_y_letra(grupo.nombre)

        # Si el nombre no se entiende, se detiene la migración para revisarlo a mano
        if resultado is None:
            raise ValueError(f'No se pudo leer el grado y la letra del grupo id {grupo.id}: "{grupo.nombre}"')

        numero, letra = resultado

        # El número del nombre debe coincidir con el grado guardado
        if numero != grupo.grado:
            raise ValueError(f'El grupo id {grupo.id} se llama "{grupo.nombre}" pero su grado es {grupo.grado}')

        if letra not in ['A', 'B', 'C']:
            raise ValueError(f'El grupo id {grupo.id} tiene la letra "{letra}", que no es A, B ni C')

        grupo.letra = letra
        grupo.nombre = f"{grupo.grado}°{letra}"
        grupo.save()


class Migration(migrations.Migration):

    dependencies = [
        ('gestion', '0013_grupo_letra'),
    ]

    operations = [
        # Al revertir no hay nada que deshacer en los datos (noop)
        migrations.RunPython(llenar_letra, migrations.RunPython.noop),
    ]
