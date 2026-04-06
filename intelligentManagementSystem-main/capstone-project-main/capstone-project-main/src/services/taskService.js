import API from "./api"

export function uiStatusToApi(status) {
  if (status === "todo") return "TODO"
  if (status === "doing") return "IN_PROGRESS"
  if (status === "done") return "DONE"
  return String(status || "TODO").toUpperCase().replace(/-/g, "_")
}

export function apiStatusToUi(status) {
  if (status === "TODO") return "todo"
  if (status === "IN_PROGRESS") return "doing"
  if (status === "DONE") return "done"
  return String(status || "").toLowerCase()
}

export function uiPriorityToApi(p) {
  const s = String(p || "medium").toLowerCase()
  if (s === "high") return "HIGH"
  if (s === "low") return "LOW"
  return "MEDIUM"
}

export function apiPriorityToUi(p) {
  if (!p) return "Medium"
  const s = String(p).toLowerCase()
  if (s === "high") return "High"
  if (s === "low") return "Low"
  return "Medium"
}

function formatDue(d) {
  if (!d) return "—"
  return String(d)
}

/** Normalized row for Kanban / lists */
export function mapTaskRow(task) {
  return {
    id: Number(task.id),
    projectId: task.projectId != null ? Number(task.projectId) : undefined,
    title: task.title,
    description: task.description ?? "",
    priority: apiPriorityToUi(task.priority),
    status: apiStatusToUi(task.status),
    assignee: task.assigneeName || "?",
    assignedToId: task.assigneeId != null ? Number(task.assigneeId) : null,
    due: formatDue(task.dueDate),
    dueDate: task.dueDate ?? null,
    members: [],
  }
}

export async function getTasks(projectId) {
  const url =
    projectId != null && !Number.isNaN(Number(projectId))
      ? `/api/tasks?projectId=${encodeURIComponent(projectId)}`
      : "/api/tasks"
  const { data } = await API.get(url)
  const rows = Array.isArray(data) ? data : []
  return { success: true, data: rows.map(mapTaskRow) }
}

export function buildTaskCreateBody({
  title,
  description,
  status,
  priority,
  dueDate,
  projectId,
  assignedTo,
}) {
  const due =
    dueDate &&
    typeof dueDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(dueDate)
      ? dueDate
      : null
  return {
    title,
    description: description || "",
    status: uiStatusToApi(status || "todo"),
    priority: uiPriorityToApi(priority || "medium"),
    dueDate: due,
    projectId: Number(projectId),
    assignedTo: assignedTo != null && assignedTo !== "" ? Number(assignedTo) : null,
  }
}

export async function createTask(body) {
  const { data } = await API.post("/api/tasks", body)
  return mapTaskRow(data)
}

function normalizeDue(d) {
  if (!d || typeof d !== "string") return null
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null
}

export function buildTaskUpdateBody(taskRow, overrides = {}) {
  const merged = { ...taskRow, ...overrides }
  const aid = merged.assignedToId
  return {
    title: merged.title,
    description: merged.description ?? "",
    status: uiStatusToApi(merged.status),
    priority: uiPriorityToApi(merged.priority),
    dueDate: normalizeDue(merged.dueDate),
    projectId: Number(merged.projectId),
    assignedTo: aid != null && aid !== "" ? Number(aid) : null,
  }
}

export async function updateTask(taskId, body) {
  const { data } = await API.put(`/api/tasks/${taskId}`, body)
  return mapTaskRow(data)
}

export async function patchTaskStatus(taskId, apiStatus) {
  const { data } = await API.patch(`/api/tasks/${taskId}/status`, { status: apiStatus })
  return mapTaskRow(data)
}

export async function deleteTask(taskId) {
  await API.delete(`/api/tasks/${taskId}`)
}
