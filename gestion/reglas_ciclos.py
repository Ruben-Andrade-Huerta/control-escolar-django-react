"""Reglas de los ciclos escolares y los periodos académicos.

Aquí está todo lo que NO puede revisar la base de datos sola (lo que sí, está en los
constraints de los modelos): fechas que se enciman, fechas dentro del ciclo y los cambios
de estado (activar y cerrar). Las reglas acordadas están en la tarjeta de Trello
"Crear modelos CicloEscolar y PeriodoAcademico".
"""
from django.db import IntegrityError, transaction

MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']


class ReglaNoCumplida(Exception):
    """Se lanza cuando una acción rompe una regla. La vista la convierte en un error 400
    con el mensaje para el usuario."""

    def __init__(self, mensaje):
        super().__init__(mensaje)
        self.mensaje = mensaje


# ---------- Ayudas ----------

def formatear_fecha(fecha):
    # date(2026, 8, 1) → "1 ago 2026"
    return f"{fecha.day} {MESES[fecha.month - 1]} {fecha.year}"


def se_enciman(inicio_a, fin_a, inicio_b, fin_b):
    """¿Los rangos de fechas A y B comparten al menos un día?

    Dos rangos NO se enciman solo si uno termina antes de que empiece el otro.
    Ejemplo: 1 ago–31 oct y 1 nov–31 ene no se enciman; 1 ago–31 oct y 15 oct–31 dic sí.
    """
    return inicio_a <= fin_b and fin_a >= inicio_b


# ---------- Ciclo escolar ----------

def activar_ciclo(ciclo):
    from .models import CicloEscolar

    if ciclo.estado == 'activo':
        raise ReglaNoCumplida(f"El ciclo {ciclo.nombre} ya está activo.")
    if ciclo.estado == 'cerrado':
        raise ReglaNoCumplida(f"El ciclo {ciclo.nombre} está cerrado y no se puede reabrir.")

    # Solo un ciclo activo: si ya hay otro, se bloquea (decisión del 29 dic 2026)
    otro_activo = CicloEscolar.objects.filter(estado='activo').exclude(pk=ciclo.pk).first()
    if otro_activo:
        raise ReglaNoCumplida(
            f"Ya hay un ciclo activo ({otro_activo.nombre}). Primero ciérralo para activar {ciclo.nombre}."
        )

    ciclo.estado = 'activo'
    try:
        ciclo.save(update_fields=['estado'])
    except IntegrityError:
        # Si dos admins activan ciclos al mismo tiempo, la restricción de la base lo detiene
        raise ReglaNoCumplida("Ya hay otro ciclo activo. Recarga la página para ver el estado actual.")


@transaction.atomic
def cerrar_ciclo(ciclo):
    # atomic: o se cierran el ciclo y TODOS sus periodos, o no se cierra nada
    if ciclo.estado == 'cerrado':
        raise ReglaNoCumplida(f"El ciclo {ciclo.nombre} ya está cerrado.")
    if ciclo.estado == 'proximo':
        raise ReglaNoCumplida(
            f"El ciclo {ciclo.nombre} todavía no ha empezado. Si se creó por error, puedes eliminarlo."
        )

    # Al cerrar un ciclo se cierran todos sus periodos (también los que estaban como "Próximo")
    ciclo.periodos.exclude(estado='cerrado').update(estado='cerrado')

    ciclo.estado = 'cerrado'
    ciclo.save(update_fields=['estado'])


# ---------- Periodo académico ----------

def activar_periodo(periodo):
    from .models import PeriodoAcademico

    if periodo.estado == 'activo':
        raise ReglaNoCumplida(f"El periodo {periodo.nombre} ya está activo.")
    if periodo.estado == 'cerrado':
        raise ReglaNoCumplida(f"El periodo {periodo.nombre} está cerrado y no se puede reabrir.")

    # Solo se activa si su ciclo está activo (decisión del 29 dic 2026)
    if periodo.ciclo.estado != 'activo':
        raise ReglaNoCumplida(
            f"Primero activa el ciclo {periodo.ciclo.nombre} para poder activar sus periodos."
        )

    otro_activo = PeriodoAcademico.objects.filter(estado='activo').exclude(pk=periodo.pk).first()
    if otro_activo:
        raise ReglaNoCumplida(
            f"Ya hay un periodo activo ({otro_activo.nombre}). Primero ciérralo para activar {periodo.nombre}."
        )

    periodo.estado = 'activo'
    try:
        periodo.save(update_fields=['estado'])
    except IntegrityError:
        raise ReglaNoCumplida("Ya hay otro periodo activo. Recarga la página para ver el estado actual.")


def cerrar_periodo(periodo):
    if periodo.estado == 'cerrado':
        raise ReglaNoCumplida(f"El periodo {periodo.nombre} ya está cerrado.")
    if periodo.estado == 'proximo':
        raise ReglaNoCumplida(
            f"El periodo {periodo.nombre} todavía no ha empezado. Si se creó por error, puedes eliminarlo."
        )

    periodo.estado = 'cerrado'
    periodo.save(update_fields=['estado'])
