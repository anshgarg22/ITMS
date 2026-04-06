import API from "./api"

/** Normalizes API team → UI shape (workspace, teams page, task board). */
export function mapApiTeamToUi(t) {
  if (!t) return null
  return {
    id: t.id,
    teamName: t.name ?? "Untitled",
    leader: t.leaderNote || t.createdByName || localStorage.getItem("userEmail") || "—",
    leaderNote: t.leaderNote ?? "",
    description: t.description ?? "",
    projectId: t.projectId ?? null,
    progress: Math.round(t.progress ?? 0),
    health: Math.round(t.health ?? 0),
    taskCount: t.taskCount ?? 0,
    createdByName: t.createdByName ?? "",
    createdById: t.createdById ?? null,
    members: (t.members || []).map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email || "",
      position: m.position || "Member",
      userId: m.userId ?? null,
    })),
  }
}

/** All teams — ADMIN only (403 for USER). */
export async function getTeams() {
  const { data } = await API.get("/api/teams")
  const rows = Array.isArray(data) ? data : []
  return rows.map(mapApiTeamToUi)
}

/** Teams the current user is on (creator or registered member) — workspace. */
export async function getTeamsMine() {
  const { data } = await API.get("/api/teams/mine")
  const rows = Array.isArray(data) ? data : []
  return rows.map(mapApiTeamToUi)
}

function requireUserId() {
  const userId = Number(localStorage.getItem("userId"))
  if (!userId || Number.isNaN(userId)) {
    throw new Error("You must be logged in to manage teams. Log in and try again.")
  }
  return userId
}

/**
 * @param {object} teamData
 * @param {string} [teamData.teamName]
 * @param {string} [teamData.name]
 * @param {string} [teamData.description]
 * @param {string} [teamData.leaderNote]
 * @param {Array<string|{userId?:number,name?:string,email?:string,position?:string}>} [teamData.members]
 */
export async function createTeam(teamData) {
  const createdBy = Number(teamData.createdBy ?? localStorage.getItem("userId"))
  if (!createdBy || Number.isNaN(createdBy)) {
    throw new Error("You must be logged in to create a team. Log in and try again.")
  }
  const rawMembers = teamData.members || []
  const members = rawMembers
    .map((m) => {
      if (typeof m === "string") {
        const name = m.trim()
        return name ? { name, position: "Member" } : null
      }
      if (m.userId != null && !Number.isNaN(Number(m.userId))) {
        return {
          userId: Number(m.userId),
          position: (m.position || "Member").trim(),
        }
      }
      const name = (m.name || "").trim()
      if (!name) return null
      return {
        name,
        email: m.email?.trim() || undefined,
        position: (m.position || "Member").trim(),
      }
    })
    .filter(Boolean)

  const { data } = await API.post("/api/teams", {
    name: (teamData.name ?? teamData.teamName ?? "").trim(),
    description: teamData.description ?? "",
    leaderNote: teamData.leaderNote?.trim() || null,
    createdBy,
    members,
  })
  return mapApiTeamToUi(data)
}

export async function updateTeam(teamId, { name, description, leaderNote }) {
  const { data } = await API.put(`/api/teams/${teamId}`, {
    name: name.trim(),
    description: description ?? "",
    leaderNote: leaderNote ?? "",
  })
  return mapApiTeamToUi(data)
}

export async function deleteTeamApi(teamId) {
  await API.delete(`/api/teams/${teamId}`)
}

export async function addTeamMember(teamId, { userId, name, email, position }) {
  const body = { position: (position || "Member").trim() }
  if (userId != null && !Number.isNaN(Number(userId))) {
    body.userId = Number(userId)
  } else if (name?.trim()) {
    body.name = name.trim()
    body.email = email?.trim() || null
  } else {
    throw new Error("Choose a user or enter a name.")
  }
  const { data } = await API.post(`/api/teams/${teamId}/members`, body)
  return mapApiTeamToUi(data)
}

export async function removeTeamMember(teamId, memberId) {
  const { data } = await API.delete(`/api/teams/${teamId}/members/${memberId}`)
  return mapApiTeamToUi(data)
}

export { requireUserId }
