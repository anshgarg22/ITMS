import { useState, useEffect } from "react"
import KanbanBoard from "../components/kanban/KanbanBoard"
import { fetchProjectsForCards } from "../services/projectService"
import { getTasks, patchTaskStatus, uiStatusToApi } from "../services/taskService"

export default function TaskBoard() {
  const [projects, setProjects] = useState([])
  const [selectedProject, setSelectedProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loadingProjects, setLoadingProjects] = useState(true)
  const [loadingTasks, setLoadingTasks] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    setLoadingProjects(true)
    setError("")
    fetchProjectsForCards({ excludeTeamLinked: true })
      .then((list) => {
        if (cancelled) return
        const mapped = list.map((p) => ({ id: p.id, name: p.name }))
        setProjects(mapped)
        if (mapped.length) {
          setSelectedProject((prev) => prev ?? mapped[0].id)
        } else {
          setSelectedProject(null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Could not load projects. Log in and ensure the backend is running.")
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingProjects(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (selectedProject == null) return
    let cancelled = false
    const token = localStorage.getItem("token")
    if (!token) {
      setError("Log in to load tasks.")
      return
    }
    setLoadingTasks(true)
    setError("")
    getTasks(selectedProject)
      .then((res) => {
        if (!cancelled) setTasks(res.data)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Could not load tasks (check auth and API)."
          )
          setTasks([])
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTasks(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedProject])

  const projectTasks = tasks.filter((t) => t.projectId === selectedProject)

  return (
    <div className="p-10">
      <h1 className="text-3xl font-bold mb-8">Task Board</h1>

      {error && (
        <p className="mb-4 text-amber-500 text-sm">{error}</p>
      )}

      <div className="flex items-center gap-4 mb-10">
        <span className="text-gray-600 dark:text-gray-400">Project</span>
        <select
          value={selectedProject ?? ""}
          onChange={(e) => setSelectedProject(Number(e.target.value))}
          disabled={loadingProjects || projects.length === 0}
          className="bg-white dark:bg-darkcard border border-gray-300 dark:border-darkborder px-4 py-2 rounded-lg text-gray-900 dark:text-gray-100"
        >
          {projects.length === 0 ? (
            <option value="">
              No projects — create one under Projects (or open a shared project from the list)
            </option>
          ) : (
            projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))
          )}
        </select>
        {loadingTasks && <span className="text-sm text-gray-500">Loading tasks…</span>}
      </div>

      {projects.length > 0 && selectedProject != null && (
        <KanbanBoard
          tasks={projectTasks}
          setTasks={setTasks}
          onTaskMoved={async (taskId, uiStatus) => {
            try {
              await patchTaskStatus(taskId, uiStatusToApi(uiStatus))
            } catch {
              const res = await getTasks(selectedProject)
              setTasks(res.data)
            }
          }}
        />
      )}
    </div>
  )
}
