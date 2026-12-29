import { Sidebar } from "../../components/comun/Sidebar";
import { Navbar } from "../../components/comun/Navbar";
import { MateriasContent } from "../../components/admin/MateriasContentAdmin";

export function MateriasAdmin() {
    return (
        <div className="flex h-screen">
            <Sidebar/>
            <div className="flex flex-col flex-1 min-w-0">
                <Navbar titulo="Materias"/>
                <MateriasContent />
            </div>
        </div>
    )
}
