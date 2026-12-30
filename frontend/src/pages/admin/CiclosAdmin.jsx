import { Sidebar } from "../../components/comun/Sidebar";
import { Navbar } from "../../components/comun/Navbar";
import { CiclosContent } from "../../components/admin/CiclosContentAdmin";

export function CiclosAdmin() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Navbar titulo="Ciclos y periodos" />
        <CiclosContent />
      </div>
    </div>
  );
}
