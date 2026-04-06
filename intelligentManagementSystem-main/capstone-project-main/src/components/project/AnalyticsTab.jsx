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
import { getProjectOverview } from "../../services/projectService"
import { fetchProjectAnalytics } from "../../services/analyticsService"
import { getTasks } from "../../services/taskService"
import {
  ANALYTICS_COLORS,
  TaskTooltip,
  buildProjectAnalyticsCharts,
} from "../../utils/analyticsCharts"

export default function AnalyticsTab({ projectId }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [analytics, setAnalytics] = useState({
    progressPct: 0,
    healthScore: 0,
    etaDays: 0,
  })
  const [overview, setOverview] = useState(null)
  const [tasks, setTasks] = useState([])

  useEffect(() => {
    if (projectId == null || Number.isNaN(Number(projectId))) {
      setError("Invalid project")
      setLoading(false)
      return
    }
    let c = false
    const token = localStorage.getItem("token")
    if (!token) {
      setError("Log in to view analytics.")
      setLoading(false)
      return
    }
    setLoading(true)
    setError("")
    Promise.all([
      fetchProjectAnalytics(projectId),
      getProjectOverview(projectId).catch(() => null),
      getTasks(projectId).then((r) => r.data),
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
        if (!c) setLoading(false)
      })
    return () => {
      c = true
    }
  }, [projectId])

  const charts = useMemo(
    () => buildProjectAnalyticsCharts(tasks, overview, analytics),
    [tasks, overview, analytics]
  )

  if (error) {
    return <p className="text-amber-400 text-sm">{error}</p>
  }

  if (loading && !tasks.length) {
    return <p className="text-gray-400 text-sm">Loading analytics…</p>
  }

  return (
    <div>
      <p className="text-gray-400 text-sm mb-4">
        API progress:{" "}
        <span className="text-white font-medium">{charts.backendProgress}%</span>
        {" · "}
        Tasks in project: {charts.taskTotal}
        {loading && " · refreshing…"}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-darkcard p-6 rounded-xl shadow border border-darkborder">
          <h3 className="font-semibold mb-4">Project progress</h3>
          <ResponsiveContainer width="100%" height={250}>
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

        <div className="bg-darkcard p-6 rounded-xl shadow border border-darkborder">
          <h3 className="font-semibold mb-4">Project health (API)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={charts.healthBar}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} />
              <Tooltip content={<TaskTooltip />} />
              <Bar dataKey="value" fill="#6366f1" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-darkcard p-6 rounded-xl shadow border border-darkborder">
          <h3 className="font-semibold mb-4">ETA hint (API)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={charts.etaLine}>
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip content={<TaskTooltip />} />
              <Line type="monotone" dataKey="completed" stroke="#10b981" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-darkcard p-6 rounded-xl shadow border border-darkborder">
          <h3 className="font-semibold mb-4">Overdue vs open</h3>
          <ResponsiveContainer width="100%" height={250}>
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

        <div className="bg-darkcard p-6 rounded-xl shadow border border-darkborder">
          <h3 className="font-semibold mb-4">Overdue by priority</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={charts.delayImpact}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} />
              <Tooltip content={<TaskTooltip />} />
              <Bar dataKey="impact" fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-darkcard p-6 rounded-xl shadow border border-darkborder">
          <h3 className="font-semibold mb-4">Tasks by assignee</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={charts.efficiency}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} />
              <Tooltip content={<TaskTooltip />} />
              <Bar dataKey="efficiency" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
