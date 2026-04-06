import axios from "axios"

// Dev: empty string + Vite proxy → same-origin requests, no CORS during npm run dev.
// Prod: optional VITE_API_BASE_URL must be the server origin only (no trailing /api) — all
// service paths already start with /api/... to match Spring's server.servlet.context-path=/api.
const baseURL =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? "" : "http://localhost:8081")

const API = axios.create({
  baseURL,
})

API.interceptors.request.use((req)=>{

 const token = localStorage.getItem("token")

 if(token){
  req.headers.Authorization = `Bearer ${token}`
 }

 return req

})

export default API