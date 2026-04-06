import { useParams, useNavigate } from "react-router-dom"
import { useState, useEffect } from "react"

import Sidebar from "../components/Sidebar"
import Topbar from "../components/Topbar"

import OverviewTab from "../components/project/OverviewTab"
import TasksTab from "../components/project/TasksTab"
import CommentsTab from "../components/project/CommentsTab"
import AnalyticsTab from "../components/project/AnalyticsTab"
import { fetchProjectRaw, deleteProjectApi, mapApiProjectToCard } from "../services/projectService"

export default function ProjectDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const projectId = Number(id)

  const [tab, setTab] = useState("overview")
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (Number.isNaN(projectId)) {
      setError("Invalid project id")
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setError("")
    fetchProjectRaw(projectId)
      .then((raw) => {
        if (!cancelled) setProject(mapApiProjectToCard(raw))
      })
      .catch(() => {
        if (!cancelled) setError("Could not load project. Check login and API.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [projectId])

  const handleDeleteProject = async () => {
    if (!project) return
    if (!window.confirm(`Delete project “${project.name}”?`)) return
    try {
      await deleteProjectApi(project.id)
      navigate("/projects")
    } catch (e) {
      alert(e.response?.data?.message || e.message || "Delete failed")
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen bg-black text-white">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <Topbar />
          <div className="p-8 text-gray-400">Loading project…</div>
        </div>
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="flex min-h-screen bg-black text-white">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <Topbar />
          <div className="p-8 text-amber-400">{error || "Not found"}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Topbar />
        <div className="p-8">
          <div className="bg-darkcard p-8 rounded-2xl mb-8 border border-darkborder">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h1 className="text-3xl font-bold mb-2">{project.name}</h1>
                <p className="text-gray-400">{project.description || "No description"}</p>
              </div>
              <div className="flex gap-2 items-center">
                <span className="px-3 py-1 bg-indigo-600 text-xs rounded-full">Active</span>
                {project.canManage && (
                  <button
                    type="button"
                    onClick={handleDeleteProject}
                    className="text-xs px-3 py-1 rounded border border-red-500 text-red-400 hover:bg-red-500/10"
                  >
                    Delete project
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 mb-6">
              <div className="bg-darkbg p-4 rounded-lg">
                <p className="text-xs text-gray-400">Tasks</p>
                <p className="font-semibold">{project.taskCount}</p>
              </div>
              <div className="bg-darkbg p-4 rounded-lg">
                <p className="text-xs text-gray-400">Health</p>
                <p className="font-semibold">{Math.round(project.health)}%</p>
              </div>
              <div className="bg-darkbg p-4 rounded-lg">
                <p className="text-xs text-gray-400">Owner</p>
                <p className="font-semibold">{project.createdByName || "—"}</p>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Project Progress</span>
                <span>{project.progress}%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-2">
                <div
                  className="bg-indigo-500 h-2 rounded-full"
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-8 border-b border-gray-800 mb-8 text-sm">
            {["overview", "tasks", "comments", "analytics"].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`pb-3 capitalize ${
                  tab === key
                    ? "border-b-2 border-indigo-500 text-indigo-500"
                    : "text-gray-400"
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          {tab === "overview" && (
            <OverviewTab projectId={projectId} canManage={project.canManage} />
          )}
          {tab === "tasks" && <TasksTab projectId={projectId} canManage={project.canManage} />}
          {tab === "comments" && (
            <CommentsTab projectId={projectId} canManage={project.canManage} />
          )}
          {tab === "analytics" && <AnalyticsTab projectId={projectId} />}
        </div>
      </div>
    </div>
  )
}
