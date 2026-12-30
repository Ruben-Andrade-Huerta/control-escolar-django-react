"""Reglas del CCV para calificaciones y asistencias.

Confirmadas por el usuario el 29 dic 2026:
- Calificaciones de 0 a 10 con dos decimales; se aprueba con 6.
- La asistencia tiene cuatro estados: presente, falta, retardo y justificada.

PROVISIONALES (lista "❓ Dudas por resolver con el CCV" en Trello): se usan estos valores mientras
el colegio responde. Al cambiarlos aquí, cambia el cálculo en todo el sistema.
"""
from decimal import Decimal

# ---------- Calificaciones ----------

CALIFICACION_MINIMA = Decimal("0.00")
CALIFICACION_MAXIMA = Decimal("10.00")
CALIFICACION_MINIMA_APROBATORIA = Decimal("6.00")


def esta_aprobada(valor):
    """¿La calificación es aprobatoria? (6.00 o más)"""
    return valor >= CALIFICACION_MINIMA_APROBATORIA


# ---------- Asistencias ----------

ESTADOS_DE_ASISTENCIA = (
    ('presente', 'Presente'),
    ('falta', 'Falta'),
    ('retardo', 'Retardo'),
    ('justificada', 'Falta justificada'),
)

# PROVISIONAL: cuántos retardos equivalen a una falta
RETARDOS_POR_FALTA = 3

# PROVISIONAL: una falta justificada no cuenta en contra (se toma como si hubiera asistido)
JUSTIFICADA_CUENTA_COMO_ASISTENCIA = True

# PROVISIONAL: porcentaje mínimo de asistencia para tener derecho a examen (None = no hay mínimo)
PORCENTAJE_MINIMO_ASISTENCIA = None


def calcular_porcentaje_asistencia(estados):
    """Recibe la lista de estados de un alumno en una clase (ej. ["presente", "retardo", "falta"])
    y regresa el porcentaje de asistencia con un decimal, o None si todavía no hay registros.

    Cómo se calcula (con los valores provisionales de arriba):
    - presente y retardo cuentan como asistencia;
    - cada RETARDOS_POR_FALTA retardos se convierten en una falta;
    - la justificada cuenta como asistencia si JUSTIFICADA_CUENTA_COMO_ASISTENCIA es True.
    """
    total = len(estados)
    if total == 0:
        return None

    faltas = estados.count('falta')
    retardos = estados.count('retardo')

    # Cada 3 retardos = 1 falta más (// es división entera: 7 // 3 = 2)
    faltas_por_retardos = retardos // RETARDOS_POR_FALTA
    faltas = faltas + faltas_por_retardos

    if not JUSTIFICADA_CUENTA_COMO_ASISTENCIA:
        faltas = faltas + estados.count('justificada')

    asistencias = total - faltas
    porcentaje = (asistencias / total) * 100
    return round(porcentaje, 1)
