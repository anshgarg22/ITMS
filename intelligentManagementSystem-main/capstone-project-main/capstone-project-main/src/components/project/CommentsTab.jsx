import { useState, useEffect } from "react"
import { Send, Pencil, Trash2 } from "lucide-react"
import { getTasks } from "../../services/taskService"
import {
  fetchCommentsForTask,
  createComment,
  updateComment,
  deleteComment,
} from "../../services/commentService"

export default function CommentsTab({ projectId, canManage = false }) {
  const [tasks, setTasks] = useState([])
  const [taskId, setTaskId] = useState(null)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState("")
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const myUserId = Number(localStorage.getItem("userId"))

  useEffect(() => {
    if (!projectId) return
    let c = false
    setLoading(true)
    getTasks(projectId)
      .then((res) => {
        if (c) return
        const list = res.data
        setTasks(list)
        setTaskId((prev) => {
          if (!list.length) return null
          if (prev != null && list.some((t) => t.id === prev)) return prev
          return list[0].id
        })
      })
      .catch(() => {
        if (!c) setError("Could not load tasks for this project.")
      })
      .finally(() => {
        if (!c) setLoading(false)
      })
    return () => {
      c = true
    }
  }, [projectId])

  useEffect(() => {
    if (taskId == null) return
    let c = false
    fetchCommentsForTask(taskId)
      .then((list) => {
        if (!c) setComments(list)
      })
      .catch(() => {
        if (!c) setComments([])
      })
    return () => {
      c = true
    }
  }, [taskId])

  const addComment = async () => {
    if (!newComment.trim() || taskId == null) return
    if (!myUserId) {
      alert("Log in to comment.")
      return
    }
    try {
      const row = await createComment({
        taskId,
        userId: myUserId,
        message: newComment.trim(),
      })
      setComments((prev) => [...prev, row])
      setNewComment("")
    } catch (e) {
      alert(e.response?.data?.message || e.message || "Failed to post")
    }
  }

  const startEdit = (c) => {
    setEditingId(c.id)
    setEditText(c.text)
  }

  const saveEdit = async () => {
    if (!editText.trim() || editingId == null) return
    try {
      const row = await updateComment(editingId, editText.trim())
      setComments((prev) => prev.map((x) => (x.id === row.id ? row : x)))
      setEditingId(null)
    } catch (e) {
      alert(e.response?.data?.message || e.message || "Update failed")
    }
  }

  const remove = async (c) => {
    if (!window.confirm("Delete this comment?")) return
    try {
      await deleteComment(c.id)
      setComments((prev) => prev.filter((x) => x.id !== c.id))
    } catch (e) {
      alert(e.response?.data?.message || e.message || "Delete failed")
    }
  }

  return (
    <div className="bg-white dark:bg-darkcard rounded-xl p-6 shadow text-black dark:text-white">
      <h2 className="text-xl font-semibold mb-4">Comments</h2>
      <p className="text-sm text-gray-500 mb-4">
        Comments are stored per task. Pick a task, then add or manage comments.
      </p>

      {error && <p className="text-amber-500 text-sm mb-4">{error}</p>}
      {loading && <p className="text-gray-500 mb-4">Loading…</p>}

      <div className="mb-6">
        <label className="text-sm font-medium block mb-1">Task</label>
        <select
          value={taskId ?? ""}
          onChange={(e) => setTaskId(Number(e.target.value))}
          className="w-full border rounded-lg px-3 py-2 bg-white dark:bg-darkbg"
        >
          {tasks.length === 0 ? (
            <option value="">No tasks — add tasks in the Tasks tab</option>
          ) : (
            tasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))
          )}
        </select>
      </div>

      <div className="space-y-6 mb-6">
        {comments.map((comment) => (
          <div key={comment.id} className="flex gap-4">
            <div className="w-10 h-10 flex items-center justify-center rounded-full bg-indigo-500 text-white font-bold shrink-0">
              {(comment.author && comment.author[0]) || "?"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1 flex-wrap">
                <span className="font-semibold">{comment.author}</span>
                <span className="text-xs text-gray-400">{comment.time}</span>
                {(canManage || comment.userId === myUserId) && editingId !== comment.id && (
                  <div className="flex gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => startEdit(comment)}
                      className="text-indigo-500"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(comment)}
                      className="text-red-500"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
              {editingId === comment.id ? (
                <div className="space-y-2">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 bg-white dark:bg-darkbg"
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={saveEdit}
                      className="px-3 py-1 bg-indigo-500 text-white rounded text-sm"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1 border rounded text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg border bg-gray-50 dark:bg-darkbg">{comment.text}</div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-3 items-center">
        <input
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a comment…"
          className="flex-1 border rounded-lg px-4 py-2 bg-white dark:bg-darkbg"
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addComment())}
        />
        <button
          type="button"
          onClick={addComment}
          disabled={taskId == null}
          className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg transition disabled:opacity-50"
        >
          <Send size={16} />
          Send
        </button>
      </div>
    </div>
  )
}
