import { SidebarAdmin } from "../../components/admin/SidebarAdmin";
import { NavbarAdmin } from '../../components/admin/NavbarAdmin'
import {UsuariosContent} from '../../components/admin/UsuariosContentAdmin'

export function UsuariosAdmin(){
    return(
        <div className="flex h-screen">
            <SidebarAdmin/>
            <div className="flex flex-col flex-1 min-w-0">
                <NavbarAdmin titulo="Usuarios"/>
                <UsuariosContent />
            </div>
        </div>
    )
}