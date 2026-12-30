"""Crear, corregir y anular calificaciones y asistencias, dejando su registro en la auditoría.

Es el ÚNICO camino para cambiar estos datos: así nunca hay un cambio sin su registro en
EvaluacionAuditLog. Cada función usa @transaction.atomic: o se guardan el dato y su registro
de auditoría, o no se guarda nada.

Aquí van las reglas del DATO (periodo activo, rango del valor, alumno del grupo...).
Las reglas de PERMISOS (que el docente sea el de esa clase, etc.) van en los endpoints (bloque 5).
"""
from datetime import date
from decimal import Decimal, InvalidOperation

from django.db import IntegrityError, transaction

from .models import Calificacion, Asistencia, EvaluacionAuditLog
from .reglas_ciclos import ReglaNoCumplida
from .reglas_evaluacion import CALIFICACION_MINIMA, CALIFICACION_MAXIMA, ESTADOS_DE_ASISTENCIA


# ---------- Reglas que comparten calificaciones y asistencias ----------

def _revisar_periodo_para_capturar(periodo):
    # Solo se registra y se corrige en el periodo activo (cerrado = bloqueado; próximo = todavía no)
    if periodo.estado == 'cerrado':
        raise ReglaNoCumplida(f"El periodo {periodo.nombre} está cerrado: ya no se pueden registrar ni corregir datos.")
    if periodo.estado == 'proximo':
        raise ReglaNoCumplida(f"El periodo {periodo.nombre} todavía no está activo.")


def _revisar_alumno_de_la_clase(alumno, grupo_materia):
    if alumno.grupo_id != grupo_materia.grupo_id:
        raise ReglaNoCumplida("El alumno no pertenece al grupo de esta clase.")


def _revisar_motivo(motivo):
    motivo = (motivo or "").strip()
    if not motivo:
        raise ReglaNoCumplida("Escribe el motivo de la anulación o corrección.")
    return motivo


def _revisar_anulacion(registro, usuario):
    if registro.anulado:
        raise ReglaNoCumplida("Este registro ya estaba anulado.")
    # En un periodo cerrado solo el admin puede anular (decisión del 30 dic 2026: el admin
    # consulta y anula, según el diseño de evaluaciones). El docente, solo en el periodo activo.
    if registro.periodo.estado == 'cerrado' and usuario.rol != 'admin':
        raise ReglaNoCumplida(
            f"El periodo {registro.periodo.nombre} está cerrado. Solo la administración puede anular este registro."
        )


def _convertir_valor(valor):
    # Acepta 8.5, "8.5" o Decimal("8.5") y lo deja con dos decimales: Decimal("8.50")
    try:
        numero = Decimal(str(valor).strip())
    except (InvalidOperation, ValueError):
        raise ReglaNoCumplida("La calificación debe ser un número.")

    # Decimal acepta "NaN" e "Infinity" como valores especiales: no son calificaciones
    if not numero.is_finite():
        raise ReglaNoCumplida("La calificación debe ser un número.")

    # Más de dos decimales se RECHAZA en lugar de redondear: en una calificación,
    # el sistema no debe cambiar el valor sin avisar (7.456 no se convierte en 7.46)
    if numero != numero.quantize(Decimal("0.01")):
        raise ReglaNoCumplida("La calificación puede tener máximo dos decimales.")

    if numero < CALIFICACION_MINIMA or numero > CALIFICACION_MAXIMA:
        raise ReglaNoCumplida("La calificación debe estar entre 0 y 10.")

    return numero.quantize(Decimal("0.01"))


def _anotar(accion, usuario, valor, motivo="", calificacion=None, asistencia=None):
    EvaluacionAuditLog.objects.create(
        accion=accion,
        usuario=usuario,
        valor=str(valor),
        motivo=motivo,
        calificacion=calificacion,
        asistencia=asistencia,
    )


# ---------- Calificaciones ----------

@transaction.atomic
def registrar_calificacion(alumno, grupo_materia, periodo, valor, usuario):
    _revisar_periodo_para_capturar(periodo)
    _revisar_alumno_de_la_clase(alumno, grupo_materia)
    numero = _convertir_valor(valor)

    try:
        # atomic interno: si la base rechaza el duplicado, solo se deshace este intento
        with transaction.atomic():
            calificacion = Calificacion.objects.create(
                alumno=alumno, grupo_materia=grupo_materia, periodo=periodo,
                valor=numero, registrada_por=usuario,
            )
    except IntegrityError:
        # La restricción "una vigente por alumno, clase y periodo"
        raise ReglaNoCumplida("Este alumno ya tiene calificación en este periodo. Para cambiarla, corrígela.")

    _anotar('creacion', usuario, numero, calificacion=calificacion)
    return calificacion


@transaction.atomic
def anular_calificacion(calificacion, motivo, usuario):
    motivo = _revisar_motivo(motivo)
    _revisar_anulacion(calificacion, usuario)

    calificacion.anulado = True
    calificacion.motivo_anulacion = motivo
    calificacion.save(update_fields=['anulado', 'motivo_anulacion', 'actualizado'])

    _anotar('anulacion', usuario, calificacion.valor, motivo, calificacion=calificacion)
    return calificacion


@transaction.atomic
def corregir_calificacion(calificacion, nuevo_valor, motivo, usuario):
    # Corregir = anular la anterior + registrar la nueva (dos registros en la auditoría)
    _revisar_periodo_para_capturar(calificacion.periodo)
    anular_calificacion(calificacion, motivo, usuario)
    return registrar_calificacion(
        calificacion.alumno, calificacion.grupo_materia, calificacion.periodo, nuevo_valor, usuario
    )


# ---------- Asistencias ----------

ESTADOS_VALIDOS = [clave for clave, _texto in ESTADOS_DE_ASISTENCIA]


def _revisar_asistencia(alumno, grupo_materia, periodo, fecha, estado):
    _revisar_periodo_para_capturar(periodo)
    _revisar_alumno_de_la_clase(alumno, grupo_materia)
    if estado not in ESTADOS_VALIDOS:
        raise ReglaNoCumplida("Estado de asistencia inválido. Usa presente, falta, retardo o justificada.")
    if fecha < periodo.fecha_inicio or fecha > periodo.fecha_fin:
        raise ReglaNoCumplida(f"La fecha no está dentro del periodo {periodo.nombre}.")
    if fecha > date.today():
        raise ReglaNoCumplida("No se puede registrar asistencia de una fecha futura.")


@transaction.atomic
def registrar_asistencia(alumno, grupo_materia, periodo, fecha, estado, usuario):
    _revisar_asistencia(alumno, grupo_materia, periodo, fecha, estado)

    try:
        with transaction.atomic():
            asistencia = Asistencia.objects.create(
                alumno=alumno, grupo_materia=grupo_materia, periodo=periodo,
                fecha=fecha, estado=estado, registrada_por=usuario,
            )
    except IntegrityError:
        raise ReglaNoCumplida("Este alumno ya tiene asistencia registrada ese día. Para cambiarla, corrígela.")

    _anotar('creacion', usuario, estado, asistencia=asistencia)
    return asistencia


@transaction.atomic
def anular_asistencia(asistencia, motivo, usuario):
    motivo = _revisar_motivo(motivo)
    _revisar_anulacion(asistencia, usuario)

    asistencia.anulado = True
    asistencia.motivo_anulacion = motivo
    asistencia.save(update_fields=['anulado', 'motivo_anulacion', 'actualizado'])

    _anotar('anulacion', usuario, asistencia.estado, motivo, asistencia=asistencia)
    return asistencia


@transaction.atomic
def corregir_asistencia(asistencia, nuevo_estado, motivo, usuario):
    _revisar_periodo_para_capturar(asistencia.periodo)
    anular_asistencia(asistencia, motivo, usuario)
    return registrar_asistencia(
        asistencia.alumno, asistencia.grupo_materia, asistencia.periodo, asistencia.fecha, nuevo_estado, usuario
    )
