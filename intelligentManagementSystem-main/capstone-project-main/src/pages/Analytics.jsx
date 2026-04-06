import { useState, useEffect, useMemo } from "react"
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  LineChart,
  Line,
} from "recharts"
import {
  fetchProjectsForCards,
  getProjectOverview,
} from "../services/projectService"
import { fetchProjectAnalytics } from "../services/analyticsService"
import { getTasks } from "../services/taskService"
import {
  ANALYTICS_COLORS,
  TaskTooltip,
  buildProjectAnalyticsCharts,
} from "../utils/analyticsCharts"

export default function Analytics() {
  const [projects, setProjects] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [loadingProjects, setLoadingProjects] = useState(true)
  const [loadingCharts, setLoadingCharts] = useState(false)
  const [error, setError] = useState("")

  const [analytics, setAnalytics] = useState({
    progressPct: 0,
    healthScore: 0,
    etaDays: 0,
  })
  const [overview, setOverview] = useState(null)
  const [tasks, setTasks] = useState([])

  useEffect(() => {
    let c = false
    setLoadingProjects(true)
    setError("")
    fetchProjectsForCards({ excludeTeamLinked: true })
      .then((list) => {
        if (c) return
        setProjects(list)
        setSelectedId((prev) => {
          if (!list.length) return null
          if (prev != null && list.some((p) => p.id === prev)) return prev
          return list[0].id
        })
      })
      .catch(() => {
        if (!c) setError("Could not load projects. Log in and ensure the API is running.")
      })
      .finally(() => {
        if (!c) setLoadingProjects(false)
      })
    return () => {
      c = true
    }
  }, [])

  useEffect(() => {
    if (selectedId == null) return
    let c = false
    const token = localStorage.getItem("token")
    if (!token) {
      setError("Log in to see analytics.")
      return
    }
    setLoadingCharts(true)
    setError("")
    Promise.all([
      fetchProjectAnalytics(selectedId),
      getProjectOverview(selectedId).catch(() => null),
      getTasks(selectedId).then((r) => r.data),
    ])
      .then(([a, ov, tlist]) => {
        if (c) return
        setAnalytics(a)
        setOverview(ov)
        setTasks(tlist)
      })
      .catch(() => {
        if (!c) setError("Could not load analytics for this project.")
      })
      .finally(() => {
        if (!c) setLoadingCharts(false)
      })
    return () => {
      c = true
    }
  }, [selectedId])

  const charts = useMemo(
    () => buildProjectAnalyticsCharts(tasks, overview, analytics),
    [tasks, overview, analytics]
  )

  const selectedProject = projects.find((p) => p.id === selectedId)

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-2">Analytics</h1>
      <p className="text-gray-500 dark:text-gray-400 text-sm mb-8">
        Charts use live tasks, project overview, and analytics endpoints for the
        selected project.
      </p>

      {error && <p className="text-amber-500 mb-4">{error}</p>}

      <div className="mb-8 flex flex-wrap items-end gap-4">
        <div>
          <label className="mr-3 font-semibold block text-sm mb-1">
            Select project
          </label>
          <select
            value={selectedId ?? ""}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            disabled={!projects.length}
            className="p-2 border rounded bg-white dark:bg-darkbg min-w-[220px]"
          >
            {projects.length === 0 ? (
              <option value="">No projects</option>
            ) : (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))
            )}
          </select>
        </div>
        {selectedProject && (
          <div className="text-sm text-gray-500 dark:text-gray-400">
            API progress:{" "}
            <span className="font-medium text-gray-800 dark:text-gray-200">
              {charts.backendProgress}%
            </span>
            {" · "}
            Tasks: {charts.taskTotal}
            {loadingCharts && " · refreshing…"}
          </div>
        )}
      </div>

      {loadingProjects ? (
        <p className="text-gray-500">Loading projects…</p>
      ) : !selectedId || !projects.length ? (
        <p className="text-gray-500">
          No projects to analyze. Create a project first.
        </p>
      ) : loadingCharts && !tasks.length ? (
        <p className="text-gray-500">Loading charts…</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard">
            <h3 className="mb-4 font-semibold">Project progress</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={charts.progressPie}
                  dataKey="value"
                  outerRadius={80}
                  nameKey="name"
                >
                  {charts.progressPie.map((_, i) => (
                    <Cell
                      key={i}
                      fill={ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<TaskTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard">
            <h3 className="mb-4 font-semibold">Project health (API)</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={charts.healthBar}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} />
                <Tooltip content={<TaskTooltip />} />
                <Bar dataKey="value" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard">
            <h3 className="mb-4 font-semibold">ETA hint (API)</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={charts.etaLine}>
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip content={<TaskTooltip />} />
                <Line type="monotone" dataKey="completed" stroke="#6366f1" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard">
            <h3 className="mb-4 font-semibold">Overdue vs open</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={charts.overduePie}
                  dataKey="value"
                  outerRadius={80}
                  nameKey="name"
                >
                  {charts.overduePie.map((_, i) => (
                    <Cell
                      key={i}
                      fill={ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<TaskTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard">
            <h3 className="mb-4 font-semibold">Overdue by priority</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={charts.delayImpact}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} />
                <Tooltip content={<TaskTooltip />} />
                <Bar dataKey="impact" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard">
            <h3 className="mb-4 font-semibold">Tasks by assignee</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={charts.efficiency}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} />
                <Tooltip content={<TaskTooltip />} />
                <Bar dataKey="efficiency" fill="#6366f1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}
