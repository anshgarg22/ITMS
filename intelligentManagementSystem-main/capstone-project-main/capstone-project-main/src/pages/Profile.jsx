import { useState, useEffect, useMemo } from "react"
import { Link } from "react-router-dom"
import Sidebar from "../components/Sidebar"
import Topbar from "../components/Topbar"
import { fetchCurrentUser, updateCurrentUser } from "../services/userService"
import { getTasks } from "../services/taskService"

function displayRole(role) {
  if (!role || !String(role).trim()) return "Member"
  return String(role)
}

export default function Profile() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [editOpen, setEditOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: "", email: "" })

  const [stats, setStats] = useState({
    completed: 0,
    assigned: 0,
    projectsActive: 0,
  })
  const [activityLines, setActivityLines] = useState([])
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    const token = localStorage.getItem("token")
    if (!token) {
      setLoadError("Log in to view your profile.")
      setLoading(false)
      return
    }

    setLoading(true)
    setLoadError("")

    Promise.all([
      fetchCurrentUser(),
      getTasks().then((r) => r.data).catch(() => []),
    ])
      .then(([me, allTasks]) => {
        if (cancelled) return
        if (!me) {
          setLoadError(
            "Could not load your profile. Is the API running (e.g. port 8081)? Try logging in again."
          )
          setUser(null)
          return
        }
        setUser(me)
        setForm({ name: me.name ?? "", email: me.email ?? "" })
        localStorage.setItem("userId", String(me.id))
        if (me.email) localStorage.setItem("userEmail", me.email)

        const myId = Number(me.id)
        const mine = allTasks.filter((t) => t.assignedToId === myId)
        const completed = mine.filter((t) => t.status === "done").length
        const projectIds = new Set(mine.map((t) => t.projectId).filter(Boolean))

        setStats({
          completed,
          assigned: mine.length,
          projectsActive: projectIds.size,
        })

        const lines = mine.slice(0, 8).map((t) => {
          const st =
            t.status === "done"
              ? "Completed"
              : t.status === "doing"
                ? "In progress"
                : "To do"
          return { id: t.id, title: t.title, st }
        })
        setActivityLines(lines)
      })
      .catch(() => {
        if (!cancelled) setLoadError("Failed to load profile data.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [retryKey])

  const initial = useMemo(
    () => (user?.name ? user.name[0] : user?.email?.[0]) ?? "?",
    [user]
  )

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const saveProfile = async () => {
    if (!form.name?.trim()) {
      alert("Name cannot be empty.")
      return
    }
    setSaving(true)
    try {
      const updated = await updateCurrentUser({ name: form.name.trim() })
      setUser(updated)
      setForm((f) => ({ ...f, name: updated.name ?? f.name }))
      setEditOpen(false)
    } catch (e) {
      console.error(e)
      alert(e.response?.data?.message || "Could not update profile.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />

      <div className="flex-1 flex flex-col">
        <Topbar />

        <div className="p-8 max-w-6xl mx-auto w-full">
          <h1 className="text-3xl font-bold mb-8">Profile</h1>

          {loadError && (
            <div className="mb-6 space-y-3">
              <p className="text-amber-400 text-sm">{loadError}</p>
              <div className="flex flex-wrap gap-3 text-sm">
                <Link
                  to="/login"
                  className="text-indigo-400 hover:underline"
                >
                  Go to login
                </Link>
                {localStorage.getItem("token") && (
                  <button
                    type="button"
                    onClick={() => setRetryKey((k) => k + 1)}
                    className="text-indigo-400 hover:underline"
                  >
                    Retry
                  </button>
                )}
              </div>
            </div>
          )}

          {loading ? (
            <p className="text-gray-400">Loading profile…</p>
          ) : !user ? null : (
            <>
              <div className="bg-darkcard border border-darkborder rounded-2xl p-8 shadow-lg mb-8">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-6">
                    <div className="w-24 h-24 rounded-full bg-indigo-500 flex items-center justify-center text-3xl font-bold uppercase">
                      {initial}
                    </div>
                    <div>
                      <h2 className="text-2xl font-semibold">{user.name}</h2>
                      <p className="text-gray-400">{displayRole(user.role)}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        name: user.name ?? "",
                        email: user.email ?? "",
                      })
                      setEditOpen(true)
                    }}
                    className="bg-indigo-500 px-4 py-2 rounded-lg hover:bg-indigo-600"
                  >
                    Edit profile
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-8 text-sm">
                  <div className="space-y-4">
                    <div>
                      <p className="text-gray-400">Email</p>
                      <p>{user.email}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-gray-400">Role</p>
                      <p>{displayRole(user.role)}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">User ID</p>
                      <p>{user.id}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
                <div className="bg-darkcard border border-darkborder rounded-xl p-6">
                  <p className="text-gray-400 text-sm mb-1">Tasks completed</p>
                  <p className="text-xl font-semibold text-green-400">
                    {stats.completed}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Assigned to you, status done
                  </p>
                </div>
                <div className="bg-darkcard border border-darkborder rounded-xl p-6">
                  <p className="text-gray-400 text-sm mb-1">Tasks assigned</p>
                  <p className="text-xl font-semibold">{stats.assigned}</p>
                  <p className="text-xs text-gray-500 mt-1">All statuses</p>
                </div>
                <div className="bg-darkcard border border-darkborder rounded-xl p-6">
                  <p className="text-gray-400 text-sm mb-1">Active projects</p>
                  <p className="text-xl font-semibold">{stats.projectsActive}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Projects where you have assigned tasks
                  </p>
                </div>
              </div>

              <div className="bg-darkcard border border-darkborder rounded-xl p-6">
                <h3 className="font-semibold mb-4">Your assigned tasks</h3>
                <div className="space-y-3 text-sm text-gray-400">
                  {activityLines.length === 0 ? (
                    <p>No assigned tasks yet.</p>
                  ) : (
                    activityLines.map((line) => (
                      <p key={line.id}>
                        <span className="text-white">{line.title}</span>
                        <span className="text-gray-500"> — {line.st}</span>
                      </p>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {editOpen && user && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-darkcard border border-darkborder rounded-xl p-6 w-[420px]">
            <h2 className="text-xl font-semibold mb-6">Edit profile</h2>
            <p className="text-xs text-gray-500 mb-4">
              Email is managed by your account; only your display name can be
              updated here.
            </p>
            <div className="space-y-4">
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Name"
                className="w-full p-3 rounded bg-darkbg border border-darkborder"
              />
              <input
                type="email"
                name="email"
                value={form.email}
                readOnly
                className="w-full p-3 rounded bg-darkbg/50 border border-darkborder text-gray-500 cursor-not-allowed"
              />
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 border border-darkborder rounded"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveProfile}
                disabled={saving}
                className="px-4 py-2 bg-indigo-500 rounded hover:bg-indigo-600 disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
