/** Clears stored session (token, profile mirrors). */
export function clearAuthStorage() {
  localStorage.removeItem("token")
  localStorage.removeItem("userId")
  localStorage.removeItem("userEmail")
  localStorage.removeItem("userRole")
  localStorage.removeItem("user")
}
