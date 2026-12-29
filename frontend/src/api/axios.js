import axios from 'axios';

const URL_API = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: URL_API,
});

// ---------- Antes de cada petición: se agrega el token ----------

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth:token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ---------- Cerrar sesión cuando el token ya no sirve ----------

// axios no es un componente de React, así que no puede usar useAuth().
// Por eso el AuthProvider le "presta" su función de cerrar sesión con configurarCierreDeSesion().
let funcionCerrarSesion = null;

export function configurarCierreDeSesion(funcion) {
  funcionCerrarSesion = funcion;
}

function cerrarSesion() {
  localStorage.removeItem('auth:token');
  localStorage.removeItem('auth:refresh');
  if (funcionCerrarSesion) {
    funcionCerrarSesion();
  }
}

// Pide un access token nuevo con el refresh token.
// Usa axios directo (no "api") para que esta petición no pase por el interceptor de abajo.
async function renovarToken() {
  const refresh = localStorage.getItem('auth:refresh');
  if (!refresh) {
    throw new Error('No hay refresh token');
  }
  const respuesta = await axios.post(`${URL_API}/token/refresh/`, { refresh });
  const nuevoToken = respuesta.data.access;
  localStorage.setItem('auth:token', nuevoToken);
  return nuevoToken;
}

// Si varias peticiones reciben 401 al mismo tiempo, todas esperan la MISMA renovación
// en lugar de pedir un token nuevo cada una
let renovacionEnCurso = null;

// ---------- Después de cada respuesta: si es 401, renovar y reintentar una vez ----------

api.interceptors.response.use(
  // Respuesta correcta: se deja pasar igual
  (response) => response,

  async (error) => {
    const peticionOriginal = error.config;
    const respuesta = error.response;

    // Solo se atienden los 401 (no autorizado). Cualquier otro error sigue su camino normal
    if (!respuesta || respuesta.status !== 401 || !peticionOriginal) {
      return Promise.reject(error);
    }

    // En el login (/token/) un 401 significa "contraseña incorrecta", no "sesión vencida":
    // se deja pasar para que la pantalla de login muestre su mensaje
    const url = peticionOriginal.url || '';
    if (url.includes('token/')) {
      return Promise.reject(error);
    }

    // Si esta petición ya se reintentó con un token nuevo y aun así da 401, la sesión ya no sirve
    if (peticionOriginal._yaReintentada) {
      cerrarSesion();
      return Promise.reject(error);
    }
    peticionOriginal._yaReintentada = true;

    try {
      if (!renovacionEnCurso) {
        renovacionEnCurso = renovarToken();
      }
      const nuevoToken = await renovacionEnCurso;

      // Se repite la petición original, ahora con el token nuevo
      peticionOriginal.headers.Authorization = `Bearer ${nuevoToken}`;
      return api(peticionOriginal);
    } catch (errorRenovacion) {
      // El refresh también venció (o no existe): se cierra la sesión
      console.error('No se pudo renovar la sesión', errorRenovacion);
      cerrarSesion();
      return Promise.reject(error);
    } finally {
      renovacionEnCurso = null;
    }
  }
);

export default api;
