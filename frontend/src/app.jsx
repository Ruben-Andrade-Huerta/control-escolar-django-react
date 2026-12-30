import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './auth/authProvider';
import PrivateRoute from './routes/PrivateRoute';
import RutaInicio from './routes/RutaInicio';
import {Login} from './pages/Login'
import { DashboardAdmin } from "./pages/admin/DashboardAdmin";
import {UsuariosAdmin} from './pages/admin/UsuariosAdmin'
import { GruposAdmin } from './pages/admin/GruposAdmin'
import { MateriasAdmin } from './pages/admin/MateriasAdmin'
import { DashboardDocente } from './pages/docente/DashboardDocente'
import { DashboardAlumno } from './pages/alumno/DashboardAlumno'
import { CambiarPasswordObligatorio } from './pages/CambiarPasswordObligatorio'
import { RUTA_CAMBIAR_PASSWORD } from './auth/rutasPorRol'
import { ControlInactividad } from './components/comun/ControlInactividad'
import { Perfil } from './pages/Perfil'
import { CiclosAdmin } from './pages/admin/CiclosAdmin'
import { CicloActivoProvider } from './contexto/CicloActivoProvider'

// Roles que pueden entrar a cada grupo de páginas (PrivateRoute manda a los demás a su propio inicio)
const SOLO_ADMIN = ['admin'];
const SOLO_DOCENTE = ['docente'];
const SOLO_ALUMNO = ['alumno'];

function App() {
  return (
    <AuthProvider>
      {/* El ciclo y periodo activos (necesita la sesión, por eso va dentro de AuthProvider) */}
      <CicloActivoProvider>
        <BrowserRouter>
          {/* Vigila la inactividad en todas las páginas (solo actúa si hay sesión) */}
          <ControlInactividad />
          <Routes>
            {/* "/" manda a la página de inicio del rol, o al login si no hay sesión */}
            <Route path='/' element={<RutaInicio />} />
            <Route path="/login" element={<Login />} />

            {/* Cambio obligatorio de la contraseña temporal (cualquier rol) */}
            <Route path={RUTA_CAMBIAR_PASSWORD} element={
                <PrivateRoute permitirPasswordTemporal={true}>
                  <CambiarPasswordObligatorio />
                </PrivateRoute>
              }
            />

            {/* Mi perfil (cualquier rol) */}
            <Route path='/perfil' element={
                <PrivateRoute>
                  <Perfil />
                </PrivateRoute>
              }
            />

            {/* ---------- Admin ---------- */}
            <Route path="/dashboard-admin" element={
                <PrivateRoute rolesPermitidos={SOLO_ADMIN}>
                  <DashboardAdmin />
                </PrivateRoute>
              }
            />
            <Route path='/usuarios-admin' element={
                <PrivateRoute rolesPermitidos={SOLO_ADMIN}>
                  <UsuariosAdmin />
                </PrivateRoute>
              }
            />
            <Route path='/admin/grupos' element={
                <PrivateRoute rolesPermitidos={SOLO_ADMIN}>
                  <GruposAdmin />
                </PrivateRoute>
              }
            />
            <Route path='/admin/materias' element={
                <PrivateRoute rolesPermitidos={SOLO_ADMIN}>
                  <MateriasAdmin />
                </PrivateRoute>
              }
            />
            <Route path='/admin/periodos' element={
                <PrivateRoute rolesPermitidos={SOLO_ADMIN}>
                  <CiclosAdmin />
                </PrivateRoute>
              }
            />

            {/* ---------- Docente ---------- */}
            <Route path='/docente' element={
                <PrivateRoute rolesPermitidos={SOLO_DOCENTE}>
                  <DashboardDocente />
                </PrivateRoute>
              }
            />

            {/* ---------- Alumno ---------- */}
            <Route path='/alumno' element={
                <PrivateRoute rolesPermitidos={SOLO_ALUMNO}>
                  <DashboardAlumno />
                </PrivateRoute>
              }
            />

            {/* Cualquier otra dirección: a la página de inicio (o al login) */}
            <Route path='*' element={<RutaInicio />} />
          </Routes>
        </BrowserRouter>
      </CicloActivoProvider>
    </AuthProvider>
  );
}

export default App;
