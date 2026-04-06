import { Bell, Sun, Moon } from "lucide-react"
import { useContext, useState, useEffect } from "react"
import { ThemeContext } from "../context/ThemeContext"
import { useNavigate } from "react-router-dom"
import { fakeNotifications } from "../data/fakeData"
import { fetchCurrentUser } from "../services/userService"

export default function Topbar() {
  const { theme, toggleTheme } = useContext(ThemeContext)
  const navigate = useNavigate()

  const [chipUser, setChipUser] = useState(() => ({
    name: "",
    email: typeof localStorage !== "undefined" ? localStorage.getItem("userEmail") || "" : "",
  }))

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) {
      setChipUser({ name: "", email: "" })
      return
    }
    const cachedEmail = localStorage.getItem("userEmail") || ""
    setChipUser((prev) => ({ ...prev, email: prev.email || cachedEmail }))
    let cancelled = false
    fetchCurrentUser()
      .then((me) => {
        if (cancelled || !me) return
        setChipUser({
          name: me.name?.trim() || "",
          email: me.email?.trim() || cachedEmail,
        })
        if (me.email) localStorage.setItem("userEmail", me.email)
        if (me.id != null) localStorage.setItem("userId", String(me.id))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const avatarInitial = (
    chipUser.name?.[0] ||
    chipUser.email?.[0] ||
    "?"
  ).toUpperCase()

  const [notifications] = useState(fakeNotifications)

const unreadCount = notifications.filter(n=>!n.read).length

return(

<div className="h-16 flex items-center justify-end px-6 gap-6
bg-white dark:bg-darkbg
border-b border-gray-200 dark:border-darkborder">


{/* Theme */}

<button onClick={toggleTheme} className="text-gray-500 dark:text-gray-400">

{theme==="dark" ? <Sun size={20}/> : <Moon size={20}/>}

</button>


{/* Notifications */}

<div className="relative">

<button
onClick={()=>navigate("/notifications")}
className="text-gray-500 dark:text-gray-400"
>
<Bell size={20}/>
</button>

{unreadCount>0 && (

<span className="absolute -top-1 -right-2 bg-red-500 text-white text-xs px-1.5 rounded-full">
{unreadCount}
</span>

)}

</div>




{/* Avatar — logged-in user (API + localStorage) */}

<div
  onClick={() => navigate("/profile")}
  className="cursor-pointer"
  title={chipUser.name || chipUser.email || "Profile"}
>
  <div className="w-9 h-9 rounded-full bg-indigo-500 flex items-center justify-center text-white text-sm font-semibold">
    {avatarInitial}
  </div>
</div>

</div>

)

}