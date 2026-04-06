import { useNavigate } from "react-router-dom"
import { useState, useEffect } from "react"
import { Plus, X } from "lucide-react"
import { useWorkspace } from "../context/WorkspaceContext"
import { getTeamsMine, createTeam } from "../services/teamService"
import { fetchUsers } from "../services/userService"

export default function WorkspaceSelect() {
  const navigate = useNavigate()
  const { setWorkspace } = useWorkspace()

  const [teams, setTeams] = useState([])
  const [users, setUsers] = useState([])
  const [loadError, setLoadError] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [teamName, setTeamName] = useState("")
  const [leader, setLeader] = useState("")
  const [pickUserId, setPickUserId] = useState("")
  const [memberUserIds, setMemberUserIds] = useState([])
  const [guestInput, setGuestInput] = useState("")
  const [guestNames, setGuestNames] = useState([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")

  useEffect(() => {
    fetchUsers()
      .then(setUsers)
      .catch(() => setUsers([]))
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoadError("")
    getTeamsMine()
      .then((list) => {
        if (!cancelled) setTeams(list)
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError("Could not load teams. Log in and ensure the backend is running.")
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const selectPersonal = () => {
    setWorkspace({ type: "personal" })
    navigate("/dashboard")
  }

  const selectTeam = (teamId) => {
    setWorkspace({ type: "team", teamId })
    navigate("/dashboard")
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaveError("")
    if (!teamName.trim()) {
      setSaveError("Team name is required.")
      return
    }
    const token = localStorage.getItem("token")
    if (!token) {
      setSaveError("Please log in first.")
      return
    }
    try {
      setSaving(true)
      const memberPayload = [
        ...memberUserIds.map((userId) => ({ userId, position: "Member" })),
        ...guestNames.map((name) => ({ name, position: "Member" })),
      ]
      const created = await createTeam({
        teamName: teamName.trim(),
        description: "",
        leaderNote: leader.trim() || undefined,
        members: memberPayload,
      })
      setTeams((prev) => [...prev, created])
      setTeamName("")
      setLeader("")
      setMemberUserIds([])
      setGuestNames([])
      setPickUserId("")
      setGuestInput("")
      setShowForm(false)
    } catch (err) {
      setSaveError(err.response?.data?.message || err.message || "Failed to create team.")
    } finally {
      setSaving(false)
    }
  }

  const addPickedUser = () => {
    if (!pickUserId) return
    const id = Number(pickUserId)
    if (memberUserIds.includes(id)) return
    setMemberUserIds([...memberUserIds, id])
    setPickUserId("")
  }

  const removeMemberUser = (id) => {
    setMemberUserIds(memberUserIds.filter((x) => x !== id))
  }

  const addGuest = () => {
    const n = guestInput.trim()
    if (!n) return
    setGuestNames([...guestNames, n])
    setGuestInput("")
  }

  const removeGuest = (index) => {
    setGuestNames(guestNames.filter((_, i) => i !== index))
  }

  const userLabel = (id) => {
    const u = users.find((x) => Number(x.id) === Number(id))
    return u ? u.name || u.email : `#${id}`
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white">
      <h1 className="text-5xl font-bold mb-12">Who&apos;s working?</h1>

      {loadError && (
        <p className="mb-6 text-amber-400 text-sm max-w-md text-center">{loadError}</p>
      )}

      <div className="flex gap-10 flex-wrap justify-center">
        <div
          onClick={selectPersonal}
          className="flex flex-col items-center cursor-pointer group"
        >
          <div className="w-36 h-36 bg-gray-700 rounded-lg flex items-center justify-center text-3xl font-bold group-hover:ring-4 ring-white transition">
            P
          </div>
          <p className="mt-3 text-lg group-hover:text-white text-gray-400">Personal</p>
        </div>

        {teams.map((team) => (
          <div
            key={team.id}
            onClick={() => selectTeam(team.id)}
            className="flex flex-col items-center cursor-pointer group"
          >
            <div className="w-36 h-36 bg-indigo-600 rounded-lg flex items-center justify-center text-3xl font-bold group-hover:ring-4 ring-white transition">
              {team.teamName.charAt(0)}
            </div>
            <p className="mt-3 text-lg group-hover:text-white text-gray-400">{team.teamName}</p>
          </div>
        ))}

        <div
          onClick={() => setShowForm(true)}
          className="flex flex-col items-center cursor-pointer group"
        >
          <div className="w-36 h-36 bg-gray-800 rounded-lg flex items-center justify-center group-hover:ring-4 ring-white transition">
            <Plus size={40} />
          </div>
          <p className="mt-3 text-lg group-hover:text-white text-gray-400">Create Team</p>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40">
          <div className="bg-white dark:bg-darkcard p-8 rounded-xl w-[420px] text-black dark:text-white">
            <h2 className="text-xl font-bold mb-6">Create Team</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="font-semibold">Team Name</label>
                <p className="text-sm text-gray-500 mb-2">Saved as a team (with a task workspace project)</p>
                <input
                  type="text"
                  placeholder="Frontend Team"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full p-3 border rounded bg-white dark:bg-darkbg text-black dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold">Leader note (optional)</label>
                <p className="text-sm text-gray-500 mb-2">Stored on the team record</p>
                <input
                  type="text"
                  placeholder="Sprint goal, leader nickname, etc."
                  value={leader}
                  onChange={(e) => setLeader(e.target.value)}
                  className="w-full p-3 border rounded bg-white dark:bg-darkbg text-black dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold">Members (optional)</label>
                <p className="text-sm text-gray-500 mb-2">
                  Add registered users from the directory, or guest names.
                </p>
                <div className="flex gap-2 mb-2">
                  <select
                    value={pickUserId}
                    onChange={(e) => setPickUserId(e.target.value)}
                    className="flex-1 p-3 border rounded bg-white dark:bg-darkbg text-black dark:text-white"
                  >
                    <option value="">Select user…</option>
                    {users
                      .filter((u) => !memberUserIds.includes(Number(u.id)))
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name || u.email}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={addPickedUser}
                    disabled={!pickUserId}
                    className="px-4 bg-gray-200 dark:bg-darkbg rounded text-black dark:text-white disabled:opacity-50"
                  >
                    Add
                  </button>
                </div>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="Guest name"
                    value={guestInput}
                    onChange={(e) => setGuestInput(e.target.value)}
                    className="flex-1 p-3 border rounded bg-white dark:bg-darkbg text-black dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={addGuest}
                    className="px-4 bg-gray-200 dark:bg-darkbg rounded text-black dark:text-white"
                  >
                    Add guest
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {memberUserIds.map((id) => (
                    <span
                      key={`u-${id}`}
                      className="flex items-center gap-2 px-3 py-1 bg-indigo-100 dark:bg-indigo-900/40 rounded-full text-sm"
                    >
                      {userLabel(id)}
                      <X
                        size={14}
                        className="cursor-pointer"
                        onClick={() => removeMemberUser(id)}
                      />
                    </span>
                  ))}
                  {guestNames.map((name, index) => (
                    <span
                      key={`g-${index}`}
                      className="flex items-center gap-2 px-3 py-1 bg-gray-200 dark:bg-darkbg rounded-full text-sm"
                    >
                      {name} (guest)
                      <X
                        size={14}
                        className="cursor-pointer"
                        onClick={() => removeGuest(index)}
                      />
                    </span>
                  ))}
                </div>
              </div>

              {saveError && <p className="text-red-500 text-sm">{saveError}</p>}

              <div className="flex justify-end gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setSaveError("")
                    setMemberUserIds([])
                    setGuestNames([])
                    setPickUserId("")
                    setGuestInput("")
                  }}
                  className="px-4 py-2 border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-silver rounded text-black disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
