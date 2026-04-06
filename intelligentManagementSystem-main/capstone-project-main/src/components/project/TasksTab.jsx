import { useState, useEffect } from "react"
import { Plus, Pencil, Trash2 } from "lucide-react"
import DatePicker from "react-datepicker"
import "react-datepicker/dist/react-datepicker.css"
import KanbanBoard from "../kanban/KanbanBoard"
import { fetchUsers } from "../../services/userService"
import {
  getTasks,
  createTask,
  buildTaskCreateBody,
  updateTask,
  buildTaskUpdateBody,
  deleteTask,
  patchTaskStatus,
  uiStatusToApi,
} from "../../services/taskService"

export default function TasksTab({ projectId, canManage = false }) {
  const [users, setUsers] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [assigneeId, setAssigneeId] = useState("")
  const [priority, setPriority] = useState("Medium")
  const [status, setStatus] = useState("todo")
  const [due, setDue] = useState(null)
  const [saving, setSaving] = useState(false)

  const [editing, setEditing] = useState(null)

  const loadTasks = () => {
    if (!projectId) return Promise.resolve()
    setError("")
    return getTasks(projectId)
      .then((res) => setTasks(res.data))
      .catch(() => setError("Failed to load tasks."))
  }

  useEffect(() => {
    if (!canManage) return
    let c = false
    fetchUsers()
      .then((u) => {
        if (!c) setUsers(u)
      })
      .catch(() => {})
    return () => {
      c = true
    }
  }, [canManage])

  useEffect(() => {
    let c = false
    setLoading(true)
    loadTasks().finally(() => {
      if (!c) setLoading(false)
    })
    return () => {
      c = true
    }
  }, [projectId])

  const resetForm = () => {
    setTitle("")
    setDescription("")
    setAssigneeId("")
    setPriority("Medium")
    setStatus("todo")
    setDue(null)
    setEditing(null)
  }

  const openEdit = (task) => {
    setEditing(task)
    setTitle(task.title)
    setDescription(task.description || "")
    setAssigneeId(task.assignedToId != null ? String(task.assignedToId) : "")
    setPriority(task.priority || "Medium")
    setStatus(task.status || "todo")
    setDue(task.dueDate ? new Date(task.dueDate + "T12:00:00") : null)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const submitTask = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    try {
      setSaving(true)
      const dueStr = due ? due.toISOString().split("T")[0] : null
      if (editing) {
        const body = buildTaskUpdateBody(
          {
            ...editing,
            title: title.trim(),
            description,
            priority,
            status,
            dueDate: dueStr,
            assignedToId: assigneeId === "" ? null : Number(assigneeId),
            projectId,
          },
          {}
        )
        const updated = await updateTask(editing.id, body)
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
      } else {
        const body = buildTaskCreateBody({
          title: title.trim(),
          description,
          status,
          priority,
          dueDate: dueStr,
          projectId,
          assignedTo: assigneeId === "" ? null : Number(assigneeId),
        })
        const created = await createTask(body)
        setTasks((prev) => [...prev, created])
      }
      resetForm()
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Save failed")
    } finally {
      setSaving(false)
    }
  }

  const removeTask = async (task) => {
    if (!window.confirm(`Delete task “${task.title}”?`)) return
    try {
      await deleteTask(task.id)
      setTasks((prev) => prev.filter((t) => t.id !== task.id))
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Delete failed")
    }
  }

  return (
    <div className="bg-white dark:bg-darkcard rounded-xl p-6 shadow text-black dark:text-white">
      <h2 className="text-xl font-semibold mb-6">Tasks</h2>
      {error && <p className="text-amber-500 text-sm mb-4">{error}</p>}
      {loading && <p className="text-gray-500 mb-4">Loading tasks…</p>}

      {!loading && (
        <div className="mb-8">
          <p className="text-sm text-gray-500 mb-3">
            Drag cards between columns to update status
            {!canManage ? " (only the lead can create or edit tasks here)." : "."}
          </p>
          <KanbanBoard
            tasks={tasks}
            setTasks={setTasks}
            onTaskMoved={async (taskId, uiStatus) => {
              try {
                const updated = await patchTaskStatus(taskId, uiStatusToApi(uiStatus))
                setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
              } catch {
                loadTasks()
              }
            }}
          />
        </div>
      )}

      {canManage && (
      <div className="space-y-4 mb-8 border-t border-gray-200 dark:border-darkborder pt-8">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex justify-between items-center gap-4 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-darkbg transition"
          >
            <div className="min-w-0">
              <p className="font-semibold">{task.title}</p>
              {task.description ? (
                <p className="text-sm text-gray-500 line-clamp-2">{task.description}</p>
              ) : null}
              <p className="text-sm text-gray-500">
                Assigned: {task.assignee} · Priority: {task.priority} · Status: {task.status}
              </p>
              <p className="text-xs text-gray-400">Due: {task.due}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(task)}
                className="p-2 border rounded-lg"
                title="Edit"
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                onClick={() => removeTask(task)}
                className="p-2 border rounded-lg text-red-500"
                title="Delete"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
      )}

      {canManage && (
      <div className="border-t pt-6">
        <h3 className="font-semibold mb-4">{editing ? "Edit Task" : "Create New Task"}</h3>
        <form onSubmit={submitTask} className="space-y-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className="w-full border rounded-lg px-3 py-2 bg-white dark:bg-darkbg"
            required
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            className="w-full border rounded-lg px-3 py-2 bg-white dark:bg-darkbg"
            rows={2}
          />
          <div className="grid grid-cols-2 gap-4">
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="border rounded-lg px-3 py-2 bg-white dark:bg-darkbg"
            >
              <option value="">Unassigned</option>
              {users.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name || m.email}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="border rounded-lg px-3 py-2 bg-white dark:bg-darkbg"
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 bg-white dark:bg-darkbg"
          >
            <option value="todo">To do</option>
            <option value="doing">In progress</option>
            <option value="done">Done</option>
          </select>
          <div>
            <DatePicker
              selected={due}
              onChange={(date) => setDue(date)}
              placeholderText="Due date (optional)"
              className="w-full border rounded-lg px-3 py-2 bg-white dark:bg-darkbg"
              dateFormat="yyyy-MM-dd"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-500 text-white px-4 py-2 rounded-lg hover:bg-indigo-600 transition disabled:opacity-50"
            >
              <Plus size={18} />
              {editing ? "Save task" : "Add task"}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 border rounded-lg"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
      )}
    </div>
  )
}
