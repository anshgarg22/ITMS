import API from "./api"

/**
 * Loads numeric analytics from the backend for one project.
 */
export async function fetchProjectAnalytics(projectId) {
  const id = encodeURIComponent(projectId)
  const [progressRes, healthRes, etaRes] = await Promise.all([
    API.get(`/api/analytics/progress/${id}`),
    API.get(`/api/analytics/health/${id}`),
    API.get(`/api/analytics/eta/${id}`),
  ])
  return {
    progressPct: Number(progressRes.data),
    healthScore: Number(healthRes.data),
    etaDays: Number(etaRes.data),
  }
}
