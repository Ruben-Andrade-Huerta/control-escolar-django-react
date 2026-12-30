from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models
from usuarios.models import Usuario
from .reglas_evaluacion import CALIFICACION_MINIMA, CALIFICACION_MAXIMA, ESTADOS_DE_ASISTENCIA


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


# ===============================================
# Calificaciones y asistencias
# Reglas del CCV y valores provisionales en gestion/reglas_evaluacion.py.
#
# Nada de esto se borra: si un dato está mal, se ANULA (anulado=True, con un motivo) y se
# registra uno nuevo. Así queda el historial de qué se capturó y qué se corrigió.
#
# on_delete=PROTECT en todas las relaciones: Django no deja borrar un alumno, una clase
# (GrupoMateria), un periodo ni un usuario que tengan calificaciones o asistencias.

class Calificacion(models.Model):
    alumno = models.ForeignKey(Alumno, on_delete=models.PROTECT, related_name='calificaciones')
    # La "clase": grupo + materia + docente
    grupo_materia = models.ForeignKey(GrupoMateria, on_delete=models.PROTECT, related_name='calificaciones')
    periodo = models.ForeignKey(PeriodoAcademico, on_delete=models.PROTECT, related_name='calificaciones')

    # 0.00 a 10.00: max_digits=4 (dos enteros + dos decimales), decimal_places=2
    valor = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        validators=[
            MinValueValidator(CALIFICACION_MINIMA, message='La calificación mínima es 0.'),
            MaxValueValidator(CALIFICACION_MAXIMA, message='La calificación máxima es 10.'),
        ],
    )

    # Quién la capturó (normalmente el docente de la clase)
    registrada_por = models.ForeignKey(Usuario, on_delete=models.PROTECT, related_name='calificaciones_registradas')

    anulado = models.BooleanField(default=False)
    motivo_anulacion = models.CharField(max_length=255, blank=True)

    # auto_now_add: se llena solo al crear; auto_now: se actualiza solo cada vez que se guarda
    creado = models.DateTimeField(auto_now_add=True)
    actualizado = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['periodo__fecha_inicio', 'alumno_id']
        constraints = [
            # Una sola calificación VIGENTE por alumno, clase y periodo.
            # Las anuladas no cuentan: al corregir, la anterior se anula y se registra otra.
            models.UniqueConstraint(
                fields=['alumno', 'grupo_materia', 'periodo'],
                condition=models.Q(anulado=False),
                name='una_calificacion_vigente_por_alumno_clase_periodo',
            ),
            # La base de datos también rechaza valores fuera de 0–10 (aunque alguien se salte el código)
            models.CheckConstraint(
                condition=models.Q(valor__gte=0) & models.Q(valor__lte=10),
                name='calificacion_entre_0_y_10',
            ),
        ]

    def clean(self):
        # Reglas que necesitan revisar otros registros (las usa el admin de Django y full_clean())
        super().clean()
        if self.alumno_id and self.grupo_materia_id:
            if self.alumno.grupo_id != self.grupo_materia.grupo_id:
                raise ValidationError('El alumno no pertenece al grupo de esta clase.')

    def __str__(self):
        estado = ''
        if self.anulado:
            estado = ' (anulada)'
        return f"{self.alumno} · {self.grupo_materia.materia} · {self.periodo.nombre}: {self.valor}{estado}"


class Asistencia(models.Model):
    alumno = models.ForeignKey(Alumno, on_delete=models.PROTECT, related_name='asistencias')
    grupo_materia = models.ForeignKey(GrupoMateria, on_delete=models.PROTECT, related_name='asistencias')
    periodo = models.ForeignKey(PeriodoAcademico, on_delete=models.PROTECT, related_name='asistencias')
    fecha = models.DateField()
    estado = models.CharField(max_length=12, choices=ESTADOS_DE_ASISTENCIA)

    registrada_por = models.ForeignKey(Usuario, on_delete=models.PROTECT, related_name='asistencias_registradas')

    anulado = models.BooleanField(default=False)
    motivo_anulacion = models.CharField(max_length=255, blank=True)

    creado = models.DateTimeField(auto_now_add=True)
    actualizado = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['fecha', 'alumno_id']
        constraints = [
            # Un solo registro VIGENTE por alumno, clase y día
            models.UniqueConstraint(
                fields=['alumno', 'grupo_materia', 'fecha'],
                condition=models.Q(anulado=False),
                name='una_asistencia_vigente_por_alumno_clase_dia',
            ),
        ]

    def clean(self):
        super().clean()
        if self.alumno_id and self.grupo_materia_id:
            if self.alumno.grupo_id != self.grupo_materia.grupo_id:
                raise ValidationError('El alumno no pertenece al grupo de esta clase.')
        if self.periodo_id and self.fecha:
            if self.fecha < self.periodo.fecha_inicio or self.fecha > self.periodo.fecha_fin:
                raise ValidationError('La fecha de la asistencia no está dentro del periodo.')

    def __str__(self):
        return f"{self.alumno} · {self.grupo_materia.materia} · {self.fecha}: {self.estado}"


# ===============================================
# Bitácora de auditoría de calificaciones y asistencias
# Cada creación o anulación deja aquí un registro que NO se puede modificar ni borrar.
# Se escribe desde gestion/servicio_evaluaciones.py, en la misma transacción que el cambio.

class EvaluacionAuditLog(models.Model):
    ACCIONES = (
        ('creacion', 'Creación'),
        ('anulacion', 'Anulación'),
    )

    accion = models.CharField(max_length=10, choices=ACCIONES)

    # Exactamente UNA de las dos va llena (lo revisa el CheckConstraint de abajo)
    calificacion = models.ForeignKey(
        Calificacion, on_delete=models.PROTECT, null=True, blank=True, related_name='auditoria'
    )
    asistencia = models.ForeignKey(
        Asistencia, on_delete=models.PROTECT, null=True, blank=True, related_name='auditoria'
    )

    # Quién y cuándo
    usuario = models.ForeignKey(Usuario, on_delete=models.PROTECT, related_name='acciones_de_evaluacion')
    fecha_hora = models.DateTimeField(auto_now_add=True)

    # Foto del valor en ese momento ("8.75" o "retardo"), para leer la bitácora sin buscar más tablas
    valor = models.CharField(max_length=20)
    motivo = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ['-fecha_hora']
        constraints = [
            # O es de una calificación, o de una asistencia; nunca de las dos ni de ninguna.
            # Se escribe como "(calificación sí y asistencia no) O (calificación no y asistencia sí)"
            models.CheckConstraint(
                condition=(
                    models.Q(calificacion__isnull=False, asistencia__isnull=True)
                    | models.Q(calificacion__isnull=True, asistencia__isnull=False)
                ),
                name='auditoria_de_calificacion_o_asistencia',
            ),
        ]

    def save(self, *args, **kwargs):
        # Solo se puede CREAR. Si ya tiene pk (ya existe), es un intento de modificarlo.
        if self.pk is not None:
            raise ValidationError('La bitácora de auditoría no se puede modificar.')
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValidationError('La bitácora de auditoría no se puede borrar.')

    def __str__(self):
        que = 'Asistencia'
        if self.calificacion_id:
            que = 'Calificación'
        return f"{self.fecha_hora:%d/%m/%Y %H:%M} · {self.get_accion_display()} de {que} · {self.valor} · {self.usuario}"
