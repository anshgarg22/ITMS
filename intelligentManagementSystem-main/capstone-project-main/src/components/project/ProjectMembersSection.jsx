import { useEffect, useState } from "react"
import { Trash2, UserPlus } from "lucide-react"
import {
  fetchProjectMembers,
  addProjectMember,
  removeProjectMember,
} from "../../services/projectService"
import { fetchUsers } from "../../services/userService"

export default function ProjectMembersSection({ projectId, canManage }) {
  const [data, setData] = useState({ lead: null, members: [] })
  const [users, setUsers] = useState([])
  const [pickId, setPickId] = useState("")

  useEffect(() => {
    fetchUsers()
      .then(setUsers)
      .catch(() => setUsers([]))
  }, [])

  const refresh = () => {
    if (!projectId) return
    fetchProjectMembers(projectId).then(setData).catch(() => setData({ lead: null, members: [] }))
  }

  useEffect(() => {
    refresh()
  }, [projectId])

  const onAdd = async () => {
    if (!pickId) return
    try {
      await addProjectMember(projectId, Number(pickId))
      setPickId("")
      refresh()
    } catch (e) {
      alert(e.response?.data?.message || e.message || "Failed to add member")
    }
  }

  const onRemove = async (userId) => {
    if (!window.confirm("Remove this member from the project?")) return
    try {
      await removeProjectMember(projectId, userId)
      refresh()
    } catch (e) {
      alert(e.response?.data?.message || e.message || "Failed to remove")
    }
  }

  const leadId = data.lead?.id
  const memberIds = new Set((data.members || []).map((m) => m.id))

  return (
    <div className="bg-darkcard border border-darkborder rounded-xl p-5 col-span-3">
      <h3 className="font-semibold mb-2">Project members</h3>
      <p className="text-xs text-gray-500 mb-4">
        The lead manages tasks and who is on the project. Other members can move tasks and comment.
      </p>
      {data.lead && (
        <p className="text-sm mb-3">
          <span className="text-gray-400">Lead:</span>{" "}
          <span className="font-medium">{data.lead.name || data.lead.email}</span>
        </p>
      )}
      <ul className="space-y-2 mb-4">
        {(data.members || []).length === 0 ? (
          <li className="text-sm text-gray-500">No additional members yet.</li>
        ) : (
          (data.members || []).map((m) => (
            <li key={m.id} className="flex justify-between items-center text-sm gap-2">
              <span>{m.name || m.email}</span>
              {canManage && (
                <button
                  type="button"
                  onClick={() => onRemove(m.id)}
                  className="text-red-400 hover:text-red-300 p-1"
                  title="Remove from project"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </li>
          ))
        )}
      </ul>
      {canManage && (
        <div className="flex flex-wrap gap-2 items-center border-t border-darkborder pt-4">
          <select
            value={pickId}
            onChange={(e) => setPickId(e.target.value)}
            className="flex-1 min-w-[200px] border border-darkborder rounded-lg px-3 py-2 bg-darkbg text-sm"
          >
            <option value="">Select user to add…</option>
            {users
              .filter((u) => u.id !== leadId && !memberIds.has(u.id))
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name || u.email}
                </option>
              ))}
          </select>
          <button
            type="button"
            onClick={onAdd}
            disabled={!pickId}
            className="flex items-center gap-1 px-3 py-2 bg-indigo-600 rounded-lg text-sm disabled:opacity-50"
          >
            <UserPlus size={16} /> Add
          </button>
        </div>
      )}
    </div>
  )
}
