import { useState, useEffect } from "react"
import { Plus, Trash2, Pencil } from "lucide-react"
import {
  getTeamsMine,
  createTeam,
  updateTeam,
  deleteTeamApi,
  addTeamMember,
  removeTeamMember,
} from "../services/teamService"
import { fetchUsers } from "../services/userService"

function currentUserId() {
  const raw = localStorage.getItem("userId")
  if (raw == null || raw === "") return NaN
  return Number(raw)
}

function isTeamCreator(team) {
  const uid = currentUserId()
  return Number.isFinite(uid) && team.createdById != null && Number(team.createdById) === uid
}

export default function Teams() {
  const [teams, setTeams] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [newName, setNewName] = useState("")
  const [newDescription, setNewDescription] = useState("")
  const [creating, setCreating] = useState(false)

  /** teamId → selected app user id for "Add user" */
  const [pickUserByTeam, setPickUserByTeam] = useState({})
  /** teamId → guest name string */
  const [guestNameByTeam, setGuestNameByTeam] = useState({})
  const [memberPosition, setMemberPosition] = useState("Member")

  const [editTeam, setEditTeam] = useState(null)
  const [editForm, setEditForm] = useState({ name: "", description: "", leaderNote: "" })
  const [savingEdit, setSavingEdit] = useState(false)

  const loadTeamsList = () => getTeamsMine()

  const refresh = () => {
    setError("")
    return loadTeamsList()
      .then(setTeams)
      .catch(() => setError("Could not load teams. Log in and check the API."))
  }

  useEffect(() => {
    fetchUsers()
      .then(setUsers)
      .catch(() => setUsers([]))
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    loadTeamsList()
      .then((list) => {
        if (!cancelled) setTeams(list)
      })
      .catch(() => {
        if (!cancelled) setError("Could not load teams. Log in and check the API.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleCreateTeam = async (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    try {
      setCreating(true)
      const created = await createTeam({
        teamName: newName.trim(),
        description: newDescription.trim(),
      })
      setTeams((prev) => [...prev, created])
      setNewName("")
      setNewDescription("")
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Create failed")
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteTeam = async (teamId, teamName) => {
    if (!window.confirm(`Delete team “${teamName}”? Its workspace tasks will be removed.`)) return
    try {
      await deleteTeamApi(teamId)
      setTeams((prev) => prev.filter((t) => t.id !== teamId))
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Delete failed")
    }
  }

  const openEdit = (team) => {
    setEditTeam(team)
    setEditForm({
      name: team.teamName,
      description: team.description || "",
      leaderNote: team.leaderNote || "",
    })
  }

  const saveEdit = async (e) => {
    e.preventDefault()
    if (!editTeam || !editForm.name.trim()) return
    try {
      setSavingEdit(true)
      const updated = await updateTeam(editTeam.id, {
        name: editForm.name.trim(),
        description: editForm.description,
        leaderNote: editForm.leaderNote,
      })
      setTeams((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
      setEditTeam(null)
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Update failed")
    } finally {
      setSavingEdit(false)
    }
  }

  const handleAddRegisteredMember = async (teamId) => {
    const raw = pickUserByTeam[teamId]
    if (!raw) return
    try {
      const updated = await addTeamMember(teamId, {
        userId: Number(raw),
        position: memberPosition.trim() || "Member",
      })
      setTeams((prev) => prev.map((t) => (t.id === teamId ? updated : t)))
      setPickUserByTeam((p) => ({ ...p, [teamId]: "" }))
    } catch (err) {
      const msg =
        typeof err.response?.data === "string"
          ? err.response.data
          : err.response?.data?.message
      alert(msg || err.message || "Could not add member")
    }
  }

  const handleAddGuestMember = async (teamId) => {
    const name = (guestNameByTeam[teamId] || "").trim()
    if (!name) return
    try {
      const updated = await addTeamMember(teamId, {
        name,
        position: memberPosition.trim() || "Member",
      })
      setTeams((prev) => prev.map((t) => (t.id === teamId ? updated : t)))
      setGuestNameByTeam((p) => ({ ...p, [teamId]: "" }))
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Could not add member")
    }
  }

  const handleRemoveMember = async (teamId, memberId) => {
    try {
      const updated = await removeTeamMember(teamId, memberId)
      setTeams((prev) => prev.map((t) => (t.id === teamId ? updated : t)))
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Could not remove member")
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Teams</h1>
      <p className="text-sm text-gray-500 mb-8">
        Create teams and manage members. Each team has a linked workspace project. Only the creator can
        rename a team or delete it; any member can add or remove people.
      </p>

        <form
          onSubmit={handleCreateTeam}
          className="flex flex-wrap gap-3 items-end mb-10 p-4 rounded-xl border dark:border-darkborder bg-white dark:bg-darkcard"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium block mb-1">Team name</label>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Platform Team"
              className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-darkbg"
            />
          </div>
          <div className="flex-[2] min-w-[220px]">
            <label className="text-sm font-medium block mb-1">Description (optional)</label>
            <input
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Short description"
              className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-darkbg"
            />
          </div>
          <button
            type="submit"
            disabled={creating || !newName.trim()}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 disabled:opacity-50"
          >
            <Plus size={16} />
            {creating ? "Saving…" : "Create team"}
          </button>
          <button type="button" onClick={() => refresh()} className="px-4 py-2 border rounded-lg">
            Refresh
          </button>
        </form>

      {loading && <p className="text-gray-500">Loading teams…</p>}
      {error && <p className="text-amber-500 mb-6">{error}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {teams.map((team) => (
          <div
            key={team.id}
            className="bg-white dark:bg-darkcard p-6 rounded-xl border dark:border-darkborder shadow"
          >
            <div className="flex justify-between items-start mb-6 gap-2">
              <div>
                <h2 className="text-xl font-semibold">{team.teamName}</h2>
                <p className="text-sm text-gray-400">Leader / note: {team.leader}</p>
                {team.description ? (
                  <p className="text-xs text-gray-500 mt-1">{team.description}</p>
                ) : null}
                <p className="text-xs text-gray-500 mt-2">
                  Tasks: {team.taskCount} · Progress {team.progress}% · Workspace project #
                  {team.projectId ?? "—"}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="text-xs bg-indigo-500 px-3 py-1 rounded-full">Team</span>
                {isTeamCreator(team) && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEdit(team)}
                      className="text-xs flex items-center gap-1 text-indigo-400 hover:underline"
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTeam(team.id, team.teamName)}
                      className="text-xs text-red-400 hover:underline"
                    >
                      Delete team
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-4 mb-6">
              {team.members.map((member) => {
                const creator = isTeamCreator(team)
                const isGuest = member.userId == null
                const canRemove = creator || isGuest
                return (
                <div
                  key={member.id}
                  className="flex items-center justify-between bg-gray-50 dark:bg-darkbg p-3 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 flex items-center justify-center rounded-full bg-indigo-500 text-white font-semibold">
                      {(member.name && member.name[0]) || "?"}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{member.name}</p>
                      <p className="text-xs text-gray-400">
                        {member.position}
                        {member.email ? ` · ${member.email}` : ""}
                      </p>
                    </div>
                  </div>
                  {/* Team creator can remove anyone; members can remove guests only. */}
                  {canRemove ? (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(team.id, member.id)}
                      className="text-red-500 hover:text-red-600"
                      title="Remove member"
                    >
                      <Trash2 size={16} />
                    </button>
                  ) : null}
                </div>
                )
              })}
            </div>

            <div className="space-y-3 border-t border-gray-200 dark:border-darkborder pt-4">
              <p className="text-xs font-medium text-gray-500">Add members</p>
              {isTeamCreator(team) && (
                <div className="flex flex-wrap gap-2 items-center mb-2">
                  <select
                    value={pickUserByTeam[team.id] ?? ""}
                    onChange={(e) =>
                      setPickUserByTeam((p) => ({ ...p, [team.id]: e.target.value }))
                    }
                    className="flex-1 min-w-[180px] px-3 py-2 border rounded-lg bg-white dark:bg-darkbg text-sm"
                  >
                    <option value="">Select registered user…</option>
                    {users
                      .filter(
                        (u) =>
                          !team.members.some(
                            (m) => m.userId != null && Number(m.userId) === Number(u.id)
                          )
                      )
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name || u.email}
                        </option>
                      ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Role"
                    value={memberPosition}
                    onChange={(e) => setMemberPosition(e.target.value)}
                    className="w-24 px-2 py-2 border rounded-lg bg-white dark:bg-darkbg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddRegisteredMember(team.id)}
                    disabled={!pickUserByTeam[team.id]}
                    className="flex items-center gap-1 px-3 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 disabled:opacity-50 text-sm"
                  >
                    <Plus size={14} />
                    Add user
                  </button>
                </div>
              )}
              <p className="text-xs text-gray-500">
                Or add someone not in the list (guest label){isTeamCreator(team) ? "" : " — anyone on the team can add guests."}
              </p>
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="text"
                  placeholder="Guest name"
                  value={guestNameByTeam[team.id] ?? ""}
                  onChange={(e) =>
                    setGuestNameByTeam((p) => ({ ...p, [team.id]: e.target.value }))
                  }
                  className="flex-1 min-w-[140px] px-3 py-2 border rounded-lg bg-white dark:bg-darkbg text-sm"
                />
                <button
                  type="button"
                  onClick={() => handleAddGuestMember(team.id)}
                  className="px-3 py-2 border rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-darkbg"
                >
                  Add guest
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editTeam && isTeamCreator(editTeam) && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={saveEdit}
            className="bg-darkcard border border-darkborder rounded-xl p-6 w-full max-w-md"
          >
            <h2 className="text-xl font-semibold mb-4">Edit team</h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm block mb-1">Name</label>
                <input
                  name="name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-darkbg border border-darkborder"
                  required
                />
              </div>
              <div>
                <label className="text-sm block mb-1">Description</label>
                <textarea
                  name="description"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-darkbg border border-darkborder min-h-[80px]"
                />
              </div>
              <div>
                <label className="text-sm block mb-1">Leader note</label>
                <input
                  name="leaderNote"
                  value={editForm.leaderNote}
                  onChange={(e) => setEditForm({ ...editForm, leaderNote: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-darkbg border border-darkborder"
                  placeholder="e.g. lead name or note"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => setEditTeam(null)}
                className="px-4 py-2 border border-darkborder rounded"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-2 bg-indigo-500 rounded disabled:opacity-50"
              >
                {savingEdit ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
