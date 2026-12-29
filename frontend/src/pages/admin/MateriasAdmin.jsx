import { SidebarAdmin } from "../../components/admin/SidebarAdmin";
import { NavbarAdmin } from "../../components/admin/NavbarAdmin";
import { MateriasContent } from "../../components/admin/MateriasContentAdmin";

export function MateriasAdmin() {
    return (
        <div className="flex h-screen">
            <SidebarAdmin/>
            <div className="flex flex-col flex-1 min-w-0">
                <NavbarAdmin titulo="Materias"/>
                <MateriasContent />
            </div>
        </div>
    )
}
