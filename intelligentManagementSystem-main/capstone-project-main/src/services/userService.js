import API from "./api"

export async function fetchUsers() {
  const { data } = await API.get("/api/users")
  return Array.isArray(data) ? data : []
}

/**
 * Current user: prefers GET /users/me (JWT). Falls back to GET /users + localStorage userId
 * if /me is unavailable or fails (e.g. older backend), as long as the token can list users.
 */
export async function fetchCurrentUser() {
  try {
    const { data } = await API.get("/api/users/me")
    if (data && data.id != null) return data
  } catch {
    /* try fallback */
  }
  const uid = localStorage.getItem("userId")
  if (uid == null || uid === "") return null
  try {
    const users = await fetchUsers()
    const me = users.find((u) => String(u.id) === String(uid))
    return me ?? null
  } catch {
    return null
  }
}

export async function updateCurrentUser({ name }) {
  const { data } = await API.put("/api/users/me", { name })
  return data
}
