import { Sidebar } from "../../components/comun/Sidebar";
import { Navbar } from "../../components/comun/Navbar";
import {UsuariosContent} from '../../components/admin/UsuariosContentAdmin'

export function UsuariosAdmin(){
    return(
        <div className="flex h-screen">
            <Sidebar/>
            <div className="flex flex-col flex-1 min-w-0">
                <Navbar titulo="Usuarios"/>
                <UsuariosContent />
            </div>
        </div>
    )
}