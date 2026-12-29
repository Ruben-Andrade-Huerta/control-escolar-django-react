import { SidebarAdmin } from "../../components/admin/SidebarAdmin";
import { NavbarAdmin } from "../../components/admin/NavbarAdmin";
import { GruposContent } from "../../components/admin/GruposContentAdmin";

export function GruposAdmin() {
    return (
        <div className="flex h-screen">
            <SidebarAdmin/>
            <div className="flex flex-col flex-1 min-w-0">
                <NavbarAdmin titulo="Grupos"/>
                <GruposContent />
            </div>
        </div>
    )
}
