import { createContext, useContext, useState } from "react"
import { clearAuthStorage } from "../utils/authRole"

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {

const [user,setUser] = useState(null)

const login = (userData, token) => {

localStorage.setItem("token", token)
setUser(userData)

}

const logout = () => {

clearAuthStorage()
setUser(null)

}

return(

<AuthContext.Provider value={{user,login,logout}}>
{children}
</AuthContext.Provider>

)

}

export const useAuth = () => useContext(AuthContext)