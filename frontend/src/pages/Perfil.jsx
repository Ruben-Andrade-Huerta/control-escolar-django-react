import { Sidebar } from "../components/comun/Sidebar";
import { Navbar } from "../components/comun/Navbar";
import { PerfilContent } from "../components/comun/PerfilContent";

// "Mi perfil": la misma página para admin, docente y alumno
export function Perfil() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Navbar titulo="Mi perfil" />
        <PerfilContent />
      </div>
    </div>
  );
}
