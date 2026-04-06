import API from "./api"

/** Map API project → projects grid row. */
export function mapApiProjectToCard(p) {
  return {
    id: p.id,
    name: p.name ?? "Untitled",
    description: p.description ?? "",
    progress: Math.round(p.progress ?? 0),
    health: p.health ?? 0,
    taskCount: p.taskCount ?? 0,
    createdByName: p.createdByName ?? "",
    createdById: p.createdById ?? null,
    teamId: p.teamId ?? null,
    /** Project lead (creator) — full CRUD on project/tasks/members */
    canManage: p.canManage === true,
  }
}

export async function fetchProjectsRaw() {
  const { data } = await API.get("/api/projects")
  return Array.isArray(data) ? data : []
}

/** @param {{ excludeTeamLinked?: boolean }} [opts] — hide projects auto-created for teams */
export async function fetchProjectsForCards(opts = {}) {
  const rows = await fetchProjectsRaw()
  let mapped = rows.map(mapApiProjectToCard)
  if (opts.excludeTeamLinked) {
    mapped = mapped.filter((p) => p.teamId == null)
  }
  return mapped
}

export async function fetchProjectRaw(id) {
  const { data } = await API.get(`/api/projects/${id}`)
  return data
}

export async function createProjectApi(body) {
  const { data } = await API.post("/api/projects", body)
  return data
}

export async function updateProjectApi(id, body) {
  const { data } = await API.put(`/api/projects/${id}`, body)
  return data
}

export async function deleteProjectApi(id) {
  await API.delete(`/api/projects/${id}`)
}

export const getProjectOverview = async (projectId) => {
  const response = await API.get(`/api/projects/${projectId}/overview`)
  return response.data
}

export async function fetchProjectMembers(projectId) {
  const { data } = await API.get(`/api/projects/${projectId}/members`)
  return data
}

export async function addProjectMember(projectId, userId) {
  const { data } = await API.post(`/api/projects/${projectId}/members`, { userId })
  return data
}

export async function removeProjectMember(projectId, userId) {
  const { data } = await API.delete(`/api/projects/${projectId}/members/${userId}`)
  return data
}
