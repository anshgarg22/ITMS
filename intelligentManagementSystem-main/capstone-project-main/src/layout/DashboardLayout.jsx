import Sidebar from "../components/Sidebar"
import Topbar from "../components/Topbar"

export default function DashboardLayout({ children }) {

return(

<div className="flex min-h-screen">

<Sidebar/>

<div className="flex-1 flex flex-col min-w-0 min-h-screen">

<Topbar/>

<main className="p-6 min-h-screen bg-white dark:bg-darkbg">
{children}
</main>

</div>

</div>

)

}