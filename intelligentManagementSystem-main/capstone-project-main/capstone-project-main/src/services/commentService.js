import API from "./api"

export function mapComment(c) {
  return {
    id: c.id,
    taskId: c.taskId,
    text: c.message,
    author: c.authorName || "User",
    userId: c.userId,
    time: c.createdAt ? new Date(c.createdAt).toLocaleString() : "",
  }
}

export async function fetchCommentsForTask(taskId) {
  const { data } = await API.get(`/api/comments/task/${taskId}`)
  const rows = Array.isArray(data) ? data : []
  return rows.map(mapComment)
}

export async function createComment({ taskId, userId, message }) {
  const { data } = await API.post("/api/comments", {
    taskId: Number(taskId),
    userId: Number(userId),
    message,
  })
  return mapComment(data)
}

export async function updateComment(commentId, message) {
  const { data } = await API.put(`/api/comments/${commentId}`, { message })
  return mapComment(data)
}

export async function deleteComment(commentId) {
  await API.delete(`/api/comments/${commentId}`)
}
