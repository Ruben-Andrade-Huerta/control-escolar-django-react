import secrets

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers


# ---------- Contraseña temporal ----------

# Letras y números SIN los que se confunden al leerlos en voz alta o en papel:
# sin 0/O, 1/l/I. Así el admin puede dictarla o anotarla sin errores.
CARACTERES_TEMPORAL = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
LARGO_TEMPORAL = 10


def generar_password_temporal():
    """Genera una contraseña aleatoria de 10 caracteres con mayúscula, minúscula y número.

    Usa el módulo secrets (y no random) porque está hecho para datos de seguridad:
    sus resultados no se pueden predecir.
    """
    while True:
        caracteres = []
        for _ in range(LARGO_TEMPORAL):
            caracteres.append(secrets.choice(CARACTERES_TEMPORAL))
        password = "".join(caracteres)

        # Se repite hasta que tenga al menos una mayúscula, una minúscula y un número
        tiene_mayuscula = any(caracter.isupper() for caracter in password)
        tiene_minuscula = any(caracter.islower() for caracter in password)
        tiene_numero = any(caracter.isdigit() for caracter in password)
        if tiene_mayuscula and tiene_minuscula and tiene_numero:
            return password


# ---------- Validar una contraseña nueva ----------

def traducir_error_password(error):
    """Mensaje en español para cada regla de AUTH_PASSWORD_VALIDATORS (settings.py).

    Se traduce por el código del error, porque Django 5.2 no trae traducido el de "muy corta"
    y así no depende del idioma configurado en LANGUAGE_CODE.
    """
    if error.code == "password_too_short":
        minimo = 8
        if error.params and "min_length" in error.params:
            minimo = error.params["min_length"]
        return f"La contraseña es muy corta: debe tener al menos {minimo} caracteres."
    if error.code == "password_too_common":
        return "La contraseña es demasiado común. Elige una más difícil de adivinar."
    if error.code == "password_entirely_numeric":
        return "La contraseña no puede tener solo números."
    if error.code == "password_too_similar":
        return "La contraseña se parece demasiado a tu nombre o a tu correo."
    # Una regla que no conocemos: se deja el mensaje original de Django
    return " ".join(error.messages)


def validar_password_nueva(password, usuario=None):
    """Revisa la contraseña con las reglas de Django y, si no cumple, lanza un error de DRF
    con la lista de problemas en español (puede haber varios a la vez)."""
    try:
        validate_password(password, user=usuario)
    except DjangoValidationError as errores:
        mensajes = []
        for error in errores.error_list:
            mensajes.append(traducir_error_password(error))
        raise serializers.ValidationError(mensajes)
