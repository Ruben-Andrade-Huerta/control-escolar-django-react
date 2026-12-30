from django.db import models
from usuarios.models import Usuario


def separar_grado_y_letra(texto):
    # Convierte textos como "Grupo 5A", "5°A" o "5a" en (5, "A").
    # Regresa None si el texto no tiene ese formato.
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


# Create your models here.
class Grupo(models.Model):
    
    TURNOS = (
        ('matutino', 'Matutino'),
        ('vespertino', 'Vespertino'),
    )
    
    GRADOS = [(i, str(i)) for i in range(1,7)]

    # Letras de grupo que usa el CCV
    LETRAS = (
        ('A', 'A'),
        ('B', 'B'),
        ('C', 'C'),
    )
    
    # El nombre ya no se escribe: se arma solo con el grado y la letra (ver save()).
    # editable=False hace que no aparezca en formularios y que el API lo trate como solo lectura.
    nombre = models.CharField(max_length=50, editable=False)
    grado = models.PositiveSmallIntegerField(choices=GRADOS) #1 al 6
    letra = models.CharField(max_length=1, choices=LETRAS)
    turno = models.CharField(max_length=20, choices=TURNOS)
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            # No puede haber dos grupos con el mismo grado y letra en el mismo turno.
            # Ej. "5°A" matutino y "5°A" vespertino sí pueden existir.
            models.UniqueConstraint(
                fields=['grado', 'letra', 'turno'],
                name='grupo_grado_letra_turno_unico',
            ),
        ]

    def save(self, *args, **kwargs):
        # Antes de guardar, el nombre se arma con el grado y la letra: 5 y "A" → "5°A"
        self.nombre = f"{self.grado}°{self.letra}"
        super().save(*args, **kwargs)
    
    def nivel(self):
        if 1<= self.grado <=3:
            return "Secundaria"
        elif 4<= self.grado <=6:
            return "Preparatoria"
        return "Desconocido"
    
    def __str__(self):
        return f"{self.nombre} - {self.grado}° - ({self.nivel()}) - {self.turno}"
    
    
class Alumno(models.Model):
    usuario = models.OneToOneField(Usuario, on_delete=models.CASCADE)
    grupo = models.ForeignKey(Grupo, on_delete=models.SET_NULL, null=True, blank=True)
    matricula = models.CharField(max_length=20, unique=True, db_index=True)

    def clean(self):
        super().clean()
        if getattr(self.usuario, 'rol', None) != 'alumno':
            from django.core.exceptions import ValidationError
            raise ValidationError('Solo se pueden dar de alta usuarios con rol alumno como Alumno.')

    def __str__(self):
        return f"{self.usuario.first_name} {self.usuario.last_name} - ({self.matricula}) - {self.grupo}"
    
    
class Especialidad(models.Model):
    materia = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return self.materia
    
    
    
class Docente(models.Model):
    usuario = models.OneToOneField(Usuario, on_delete=models.CASCADE, related_name="perfil_docente")
    # Número de empleado que le da el colegio. null=True porque los docentes que ya existían no tienen uno;
    # el serializer lo pide obligatorio al dar de alta a un docente nuevo.
    # unique + null: PostgreSQL permite varios NULL, pero no dos números iguales.
    numero_empleado = models.CharField(max_length=20, unique=True, null=True, blank=True)
    # Cédula profesional: opcional (no todos los docentes la tienen o la entregan al inicio).
    # Vacía se guarda como NULL, no como "", para que la regla unique no choque entre docentes sin cédula.
    cedula = models.CharField(max_length=30, unique=True, null=True, blank=True, db_index=True)
    especialidades = models.ManyToManyField(
        Especialidad,
        related_name="docentes",
        blank=True,
    )

    def clean(self):
        super().clean()
        if getattr(self.usuario, 'rol', None) != 'docente':
            from django.core.exceptions import ValidationError
            raise ValidationError('Solo se pueden dar de alta usuarios con rol docente como Docente.')

    def __str__(self):
        especialidades = ", ".join([e.materia for e in self.especialidades.all()])
        return f"{self.usuario.first_name} {self.usuario.last_name} - {especialidades}"
     
    
class Materia(models.Model):
    nombre = models.CharField(max_length=100)
    clave = models.CharField(max_length=20, unique=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.nombre
    
class GrupoMateria(models.Model):
    grupo = models.ForeignKey(Grupo, on_delete=models.CASCADE)
    materia = models.ForeignKey(Materia, on_delete=models.CASCADE)
    docente = models.ForeignKey(Docente, on_delete=models.CASCADE)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        unique_together = ('grupo', 'materia')
    
    def __str__(self):
        return f"{self.grupo} - {self.materia} ({self.docente})"

# ===============================================
# Ciclo escolar y periodos académicos
# Dos niveles: el CicloEscolar es el año (ej. "2026–2027") y dentro tiene sus
# PeriodoAcademico (Primer Parcial, Segundo Parcial, Examen Final...).
# Las reglas completas están en la tarjeta de Trello "Crear modelos CicloEscolar y PeriodoAcademico".

ESTADOS_DE_PERIODO = (
    ('proximo', 'Próximo'),
    ('activo', 'Activo'),
    ('cerrado', 'Cerrado'),
)


class CicloEscolar(models.Model):
    nombre = models.CharField(max_length=20, unique=True)
    fecha_inicio = models.DateField()
    fecha_fin = models.DateField()
    # El estado solo cambia con activar() y cerrar(), nunca editándolo directo
    estado = models.CharField(max_length=10, choices=ESTADOS_DE_PERIODO, default='proximo')

    class Meta:
        ordering = ['-fecha_inicio']
        constraints = [
            # Restricción parcial: "estado" solo tiene que ser único cuando vale 'activo'.
            # Así la base de datos misma impide que haya dos ciclos activos.
            models.UniqueConstraint(
                fields=['estado'],
                condition=models.Q(estado='activo'),
                name='un_solo_ciclo_activo',
            ),
            # La fecha de cierre siempre después de la de inicio (F() compara dos columnas)
            models.CheckConstraint(
                condition=models.Q(fecha_fin__gt=models.F('fecha_inicio')),
                name='ciclo_fecha_fin_despues_de_inicio',
            ),
        ]

    def __str__(self):
        return f"Ciclo {self.nombre} ({self.estado})"


class PeriodoAcademico(models.Model):
    # PROTECT: no se puede borrar un ciclo que tenga periodos (hay que borrar los periodos primero)
    ciclo = models.ForeignKey(CicloEscolar, on_delete=models.PROTECT, related_name='periodos')
    nombre = models.CharField(max_length=50)
    fecha_inicio = models.DateField()
    fecha_fin = models.DateField()
    estado = models.CharField(max_length=10, choices=ESTADOS_DE_PERIODO, default='proximo')

    class Meta:
        ordering = ['fecha_inicio']
        constraints = [
            # El nombre no se repite dentro del mismo ciclo ("Primer Parcial" puede existir en cada ciclo)
            models.UniqueConstraint(fields=['ciclo', 'nombre'], name='periodo_nombre_unico_en_su_ciclo'),
            # Solo un periodo activo en todo el sistema
            models.UniqueConstraint(
                fields=['estado'],
                condition=models.Q(estado='activo'),
                name='un_solo_periodo_activo',
            ),
            models.CheckConstraint(
                condition=models.Q(fecha_fin__gt=models.F('fecha_inicio')),
                name='periodo_fecha_fin_despues_de_inicio',
            ),
        ]

    def __str__(self):
        return f"{self.nombre} · {self.ciclo.nombre} ({self.estado})"
