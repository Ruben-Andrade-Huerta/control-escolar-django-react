import { Sidebar } from "../../components/comun/Sidebar";
import { Navbar } from "../../components/comun/Navbar";
import { DashboardDocenteContent } from "../../components/docente/DashboardDocenteContent";

export function DashboardDocente() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Navbar titulo="Inicio" />
        <DashboardDocenteContent />
      </div>
    </div>
  );
}
