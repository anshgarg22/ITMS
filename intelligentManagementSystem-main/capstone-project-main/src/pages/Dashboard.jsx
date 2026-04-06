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

export default function Dashboard() {
  const [projects, setProjects] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [loadingDash, setLoadingDash] = useState(false)
  const [error, setError] = useState("")

  const [analytics, setAnalytics] = useState({ progressPct: 0, healthScore: 0, etaDays: 0 })
  const [overview, setOverview] = useState(null)
  const [tasks, setTasks] = useState([])

  useEffect(() => {
    let c = false
    setError("")
    // Show only non-team-linked projects so the dropdown matches the Projects page.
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
    return () => {
      c = true
    }
  }, [])

  useEffect(() => {
    if (selectedId == null) return
    let c = false
    const token = localStorage.getItem("token")
    if (!token) {
      setError("Log in to see dashboard data.")
      return
    }
    setLoadingDash(true)
    setTasks([])
    setError("")
    ;(async () => {
      const [aRes, ovRes, tRes] = await Promise.allSettled([
        fetchProjectAnalytics(selectedId),
        getProjectOverview(selectedId),
        getTasks(selectedId),
      ])
      if (c) return
      let warn = ""
      if (aRes.status === "fulfilled") {
        setAnalytics(aRes.value)
      } else {
        warn = "Some analytics endpoints failed; charts may show zeros."
        setAnalytics({ progressPct: 0, healthScore: 0, etaDays: 0 })
      }
      if (ovRes.status === "fulfilled") setOverview(ovRes.value)
      else setOverview(null)
      if (tRes.status === "fulfilled") setTasks(tRes.value.data ?? [])
      else {
        warn = warn || "Could not load tasks for this project."
        setTasks([])
      }
      if (warn) setError(warn)
      setLoadingDash(false)
    })()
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
      <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
      <p className="text-gray-500 dark:text-gray-400 text-sm mb-8">
        Projects and charts load from your database. Select a project to refresh analytics.
      </p>

      {error && <p className="text-amber-500 mb-4">{error}</p>}

      {/* Analytics */}
      <section>
        <h2 className="text-xl font-semibold mb-4">Analytics</h2>

        <div className="mb-6 flex flex-wrap items-end gap-4">
          <div>
            <label className="mr-3 font-semibold block text-sm mb-1">Project</label>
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
            <div className="text-sm text-gray-500">
              API progress: <span className="font-medium text-gray-800 dark:text-gray-200">{charts.backendProgress}%</span>
              {" · "}
              Tasks loaded: {charts.taskTotal}
              {loadingDash && " · refreshing…"}
            </div>
          )}
        </div>

        {!selectedId || !projects.length ? null : loadingDash ? (
          <p className="text-gray-500">Loading analytics…</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard min-w-0">
              <h3 className="mb-4 font-semibold">Task completion (from DB tasks)</h3>
              <div className="h-[220px] w-full min-h-[220px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={charts.progressPie} dataKey="value" outerRadius={80} nameKey="name">
                      {charts.progressPie.map((_, i) => (
                        <Cell key={i} fill={ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<TaskTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard min-w-0">
              <h3 className="mb-4 font-semibold">Project health (API)</h3>
              <div className="h-[220px] w-full min-h-[220px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.healthBar}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} />
                    <Tooltip content={<TaskTooltip />} />
                    <Bar dataKey="value" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard min-w-0">
              <h3 className="mb-4 font-semibold">ETA hint (API)</h3>
              <div className="h-[220px] w-full min-h-[220px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.etaLine}>
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip content={<TaskTooltip />} />
                    <Line type="monotone" dataKey="completed" stroke="#6366f1" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard min-w-0">
              <h3 className="mb-4 font-semibold">Overdue vs open (overview)</h3>
              <div className="h-[220px] w-full min-h-[220px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={charts.overduePie} dataKey="value" outerRadius={80} nameKey="name">
                      {charts.overduePie.map((_, i) => (
                        <Cell key={i} fill={ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<TaskTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard min-w-0">
              <h3 className="mb-4 font-semibold">Overdue by priority (derived)</h3>
              <div className="h-[220px] w-full min-h-[220px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.delayImpact}>
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip content={<TaskTooltip />} />
                    <Bar dataKey="impact" fill="#f59e0b" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 border rounded-xl dark:border-darkborder bg-white dark:bg-darkcard min-w-0">
              <h3 className="mb-4 font-semibold">Tasks by assignee</h3>
              <div className="h-[220px] w-full min-h-[220px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.efficiency}>
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip content={<TaskTooltip />} />
                    <Bar dataKey="efficiency" fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
