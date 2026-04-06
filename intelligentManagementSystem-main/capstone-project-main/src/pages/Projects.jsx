import { useState, useEffect } from "react"
import { Plus, X, Pencil, Trash2 } from "lucide-react"
import { useNavigate } from "react-router-dom"
import {
  fetchProjectsForCards,
  createProjectApi,
  updateProjectApi,
  deleteProjectApi,
} from "../services/projectService"

function currentUserId() {
  const n = Number(localStorage.getItem("userId"))
  return Number.isNaN(n) ? null : n
}

export default function Projects() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [openModal, setOpenModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")

  const [form, setForm] = useState({ name: "", description: "" })

  const load = () => {
    setError("")
    return fetchProjectsForCards({ excludeTeamLinked: true }).then(setProjects)
      .catch(() => setError("Failed to load projects. Log in and check the API."))
  }

  useEffect(() => {
    let c = false
    setLoading(true)
    load().finally(() => {
      if (!c) setLoading(false)
    })
    return () => {
      c = true
    }
  }, [])

  const openCreate = () => {
    setEditId(null)
    setForm({ name: "", description: "" })
    setSaveError("")
    setSaving(false)
    setOpenModal(true)
  }

  const openEdit = (p) => {
    setEditId(p.id)
    setForm({
      name: p.name,
      description: p.description || "",
    })
    setSaveError("")
    setSaving(false)
    setOpenModal(true)
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaveError("")
    try {
      setSaving(true)
      if (editId == null) {
        await createProjectApi({
          name: form.name.trim(),
          description: form.description.trim(),
        })
      } else {
        await updateProjectApi(editId, {
          name: form.name.trim(),
          description: form.description.trim(),
        })
      }
      await load()
      setOpenModal(false)
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data ||
        err?.message ||
        "Save failed"
      console.error("Project save failed:", err)
      setSaveError(
        typeof msg === "string" ? msg : JSON.stringify(msg, null, 2)
      )
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete project “${p.name}”? Tasks and comments under it may fail until removed.`)) return
    try {
      await deleteProjectApi(p.id)
      await load()
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Delete failed")
    }
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Projects</h1>
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-2 bg-silver text-black px-4 py-2 rounded-lg hover:opacity-90 transition"
        >
          <Plus size={18} />
          Create Project
        </button>
      </div>

      {error && <p className="text-amber-500 mb-4">{error}</p>}
      {loading && <p className="text-gray-500 mb-4">Loading…</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => (
          <div
            key={project.id}
            className="bg-white dark:bg-darkcard rounded-xl p-6 shadow-md border dark:border-darkborder hover:shadow-xl transition"
          >
            <span className="text-xs px-2 py-1 bg-indigo-100 text-indigo-600 rounded-full mb-2 inline-block">
              Active
            </span>
            <h2 className="text-xl font-semibold mb-2">{project.name}</h2>
            <p className="text-gray-500 text-sm mb-4 line-clamp-3">{project.description || "—"}</p>

            <div className="mb-4">
              <p className="text-sm mb-2 font-medium">Progress {project.progress}%</p>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div
                  className="h-3 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>

            <p className="text-sm text-gray-500 mb-4">
              Tasks: {project.taskCount}
              {project.createdByName ? ` · Owner: ${project.createdByName}` : ""}
            </p>

            <div className="flex gap-2 mb-2">
              <button
                type="button"
                onClick={() => navigate(`/project/${project.id}`)}
                className="flex-1 border rounded-lg py-2 hover:bg-gray-100 dark:hover:bg-darkbg transition"
              >
                Open
              </button>
              {project.canManage && (
                <>
                  <button
                    type="button"
                    onClick={() => openEdit(project)}
                    className="p-2 border rounded-lg hover:bg-gray-100 dark:hover:bg-darkbg"
                    title="Edit"
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(project)}
                    className="p-2 border rounded-lg text-red-500 hover:bg-red-500/10"
                    title="Delete"
                  >
                    <Trash2 size={18} />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {openModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white dark:bg-darkcard w-full max-w-md p-6 rounded-xl shadow-lg relative text-black dark:text-white">
            <button
              type="button"
              onClick={() => setOpenModal(false)}
              className="absolute right-4 top-4 text-gray-500 hover:text-black dark:hover:text-white"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-semibold mb-4">
              {editId == null ? "Create New Project" : "Edit Project"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                name="name"
                placeholder="Project Name"
                value={form.name}
                onChange={handleChange}
                required
                className="w-full border rounded-lg px-3 py-2 bg-white dark:bg-darkbg text-black dark:text-white"
              />
              <textarea
                name="description"
                placeholder="Project Description"
                value={form.description}
                onChange={handleChange}
                className="w-full border rounded-lg px-3 py-2 bg-white dark:bg-darkbg text-black dark:text-white"
              />
              {saveError && (
                <p className="text-sm text-amber-500">{saveError}</p>
              )}
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-silver text-black py-2 rounded-lg hover:opacity-90 transition disabled:opacity-50"
              >
                {saving ? "Saving…" : editId == null ? "Create Project" : "Save Changes"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
