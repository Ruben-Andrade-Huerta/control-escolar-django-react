import { Sidebar } from "../../components/comun/Sidebar";
import { DashboardContent } from "../../components/admin/DashboardContent";
import { Navbar } from "../../components/comun/Navbar";

export function DashboardAdmin() {
    return(
        <div className="flex h-screen">
            <Sidebar/>
            <div className="flex flex-col flex-1 min-w-0">
                <Navbar titulo="Dashboard"/>
                <DashboardContent/>
                {/* <FooterAdmin/> */}
            </div>
        </div>
    )
}