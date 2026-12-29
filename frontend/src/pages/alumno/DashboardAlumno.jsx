import { Sidebar } from "../../components/comun/Sidebar";
import { Navbar } from "../../components/comun/Navbar";
import { DashboardAlumnoContent } from "../../components/alumno/DashboardAlumnoContent";

export function DashboardAlumno() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Navbar titulo="Inicio" />
        <DashboardAlumnoContent />
      </div>
    </div>
  );
}
