export const ANALYTICS_COLORS = ["#6366f1", "#10b981", "#ef4444", "#f59e0b"]

export function TaskTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const data = payload[0].payload
  return (
    <div className="bg-gray-900 border border-gray-700 p-3 rounded-lg text-sm shadow text-white">
      <p className="font-semibold mb-2">{data.name || data.day}</p>
      {data.tasks?.length > 0 && (
        <ul className="space-y-1 max-h-40 overflow-y-auto">
          {data.tasks.map((task, i) => (
            <li key={i}>• {task}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function buildProjectAnalyticsCharts(tasks, overview, analytics) {
  const done = tasks.filter((t) => t.status === "done")
  const open = tasks.filter((t) => t.status !== "done")
  const doneTitles = done.map((t) => t.title)
  const openTitles = open.map((t) => t.title)

  const progressPie = [
    { name: "Completed", value: done.length, tasks: doneTitles },
    { name: "Remaining", value: open.length, tasks: openTitles },
  ]

  const healthBar = [
    {
      name: "Health score",
      value: Math.round(
        Number.isFinite(analytics.healthScore) ? analytics.healthScore : 0
      ),
    },
  ]

  const etaDays = Number.isFinite(analytics.etaDays) ? analytics.etaDays : 0
  const etaLine = [
    {
      day: "Estimate",
      completed: etaDays,
      tasks: [
        `~${etaDays} day(s) to clear remaining tasks (backend heuristic)`,
      ],
    },
  ]

  const overdueTitles = overview?.overdueTasks?.length
    ? overview.overdueTasks
    : []
  const overdueCount = overdueTitles.length
  const notOverdueOpen = Math.max(0, open.length - overdueCount)
  const overduePie = [
    { name: "Overdue / at risk", value: overdueCount, tasks: overdueTitles },
    { name: "Open (not overdue)", value: notOverdueOpen, tasks: [] },
  ]

  const delayImpact = ["High", "Medium", "Low"].map((name) => {
    const lower = name.toLowerCase()
    const overdueOfPri = open.filter(
      (t) =>
        t.priority?.toLowerCase() === lower &&
        overdueTitles.includes(t.title)
    )
    return {
      name: `${name} priority`,
      impact: overdueOfPri.length,
      tasks: overdueOfPri.map((t) => t.title),
    }
  })

  const byAssignee = {}
  tasks.forEach((t) => {
    const key = t.assignee || "Unassigned"
    if (!byAssignee[key]) byAssignee[key] = []
    byAssignee[key].push(t.title)
  })
  const efficiency = Object.entries(byAssignee).map(([name, titles]) => ({
    name,
    efficiency: titles.length,
    tasks: titles,
  }))

  const backendProgress = Math.round(
    Number.isFinite(analytics.progressPct) ? analytics.progressPct : 0
  )

  return {
    progressPie,
    healthBar,
    etaLine,
    overduePie,
    delayImpact,
    efficiency,
    backendProgress,
    taskTotal: tasks.length,
  }
}
