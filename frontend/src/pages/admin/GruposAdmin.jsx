import { Sidebar } from "../../components/comun/Sidebar";
import { Navbar } from "../../components/comun/Navbar";
import { GruposContent } from "../../components/admin/GruposContentAdmin";

export function GruposAdmin() {
    return (
        <div className="flex h-screen">
            <Sidebar/>
            <div className="flex flex-col flex-1 min-w-0">
                <Navbar titulo="Grupos"/>
                <GruposContent />
            </div>
        </div>
    )
}
