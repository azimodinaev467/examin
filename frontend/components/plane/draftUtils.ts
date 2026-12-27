export type DraftPriority = "none" | "low" | "medium" | "high" | "urgent"

export interface DraftProject {
  id: string
  name: string
  identifier: string
}

export interface DraftState {
  id: string
  name: string
  color: string
  group: "backlog" | "unstarted" | "started" | "completed" | "cancelled" | string
  is_default?: boolean
  order?: number
}

export interface DraftMember {
  user_id: string
  role?: string
  user?: {
    id: string
    email?: string
    display_name?: string
    avatar_url?: string | null
  }
}

export interface DraftLabel {
  id: string
  name: string
  color: string
}

export interface DraftIssueRef {
  id: string
  sequence_id: number
  title: string
  parent_id?: string | null
}

export interface DraftCycleRef {
  id: string
  name: string
  status?: string
  start_date?: string | null
  end_date?: string | null
}

export interface DraftModuleRef {
  id: string
  name: string
  status?: string
  start_date?: string | null
  target_date?: string | null
}

export interface DraftItem {
  id: string
  title: string
  description: string
  project_id: string
  state_id: string
  priority: DraftPriority
  assignee_ids: string[]
  start_date: string | null
  due_date: string | null
  label_ids: string[]
  parent_id: string | null
  cycle_id: string | null
  module_id: string | null
  created_at: string
  updated_at: string
}

export const PRIORITY_OPTIONS: { value: DraftPriority; label: string; rank: number; color: string }[] = [
  { value: "none", label: "None", rank: 0, color: "#73737a" },
  { value: "urgent", label: "Urgent", rank: 4, color: "#ef4444" },
  { value: "high", label: "High", rank: 3, color: "#f97316" },
  { value: "medium", label: "Medium", rank: 2, color: "#eab308" },
  { value: "low", label: "Low", rank: 1, color: "#3b9ed6" },
]

export const PRIORITY_META: Record<DraftPriority, { label: string; rank: number; color: string }> = {
  none: { label: "None", rank: 0, color: "#73737a" },
  urgent: { label: "Urgent", rank: 4, color: "#ef4444" },
  high: { label: "High", rank: 3, color: "#f97316" },
  medium: { label: "Medium", rank: 2, color: "#eab308" },
  low: { label: "Low", rank: 1, color: "#3b9ed6" },
}

export function getDraftsStorageKey(workspaceSlug: string): string {
  return `drafts_${workspaceSlug}`
}

function isValidPriority(value: unknown): value is DraftPriority {
  return value === "none" || value === "low" || value === "medium" || value === "high" || value === "urgent"
}

export function normalizeDraft(raw: unknown, fallbackProjectId = ""): DraftItem | null {
  if (!raw || typeof raw !== "object") return null
  const obj = raw as Record<string, unknown>
  const title = typeof obj.title === "string" ? obj.title : ""
  if (!title.trim() && !(typeof obj.description === "string" && obj.description.trim())) {
    return null
  }
  const now = new Date().toISOString()
  const rawId = obj.id
  const id = typeof rawId === "string" || typeof rawId === "number" ? String(rawId) : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const createdAt =
    typeof obj.created_at === "string"
      ? obj.created_at
      : typeof rawId === "number" && Number.isFinite(rawId)
        ? new Date(rawId).toISOString()
        : now

  return {
    id,
    title,
    description: typeof obj.description === "string" ? obj.description : "",
    project_id: typeof obj.project_id === "string" && obj.project_id ? obj.project_id : fallbackProjectId,
    state_id: typeof obj.state_id === "string" ? obj.state_id : "",
    priority: isValidPriority(obj.priority) ? obj.priority : "none",
    assignee_ids: Array.isArray(obj.assignee_ids)
      ? obj.assignee_ids.filter((item): item is string => typeof item === "string")
      : [],
    start_date: typeof obj.start_date === "string" && obj.start_date ? obj.start_date : null,
    due_date: typeof obj.due_date === "string" && obj.due_date ? obj.due_date : null,
    label_ids: Array.isArray(obj.label_ids)
      ? obj.label_ids.filter((item): item is string => typeof item === "string")
      : [],
    parent_id: typeof obj.parent_id === "string" && obj.parent_id ? obj.parent_id : null,
    cycle_id: typeof obj.cycle_id === "string" && obj.cycle_id ? obj.cycle_id : null,
    module_id: typeof obj.module_id === "string" && obj.module_id ? obj.module_id : null,
    created_at: createdAt,
    updated_at: typeof obj.updated_at === "string" ? obj.updated_at : createdAt,
  }
}

export function loadDraftsFromStorage(workspaceSlug: string, fallbackProjectId = ""): DraftItem[] {
  if (typeof window === "undefined") return []
  try {
    const saved = window.localStorage.getItem(getDraftsStorageKey(workspaceSlug))
    if (!saved) return []
    const parsed: unknown = JSON.parse(saved)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((item) => normalizeDraft(item, fallbackProjectId))
      .filter((item): item is DraftItem => item !== null)
  } catch {
    return []
  }
}

export const DRAFTS_EVENT = "plane-drafts-updated"

export function subscribeDraftsStorage(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {}
  const handler = () => callback()
  window.addEventListener("storage", handler)
  window.addEventListener(DRAFTS_EVENT, handler)
  return () => {
    window.removeEventListener("storage", handler)
    window.removeEventListener(DRAFTS_EVENT, handler)
  }
}

export function readRawDraftsSnapshot(workspaceSlug: string): string {
  if (typeof window === "undefined") return "[]"
  try {
    return window.localStorage.getItem(getDraftsStorageKey(workspaceSlug)) || "[]"
  } catch {
    return "[]"
  }
}

export function parseRawDrafts(rawSnapshot: string, fallbackProjectId = ""): DraftItem[] {
  try {
    const parsed: unknown = JSON.parse(rawSnapshot)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((item) => normalizeDraft(item, fallbackProjectId))
      .filter((item): item is DraftItem => item !== null)
  } catch {
    return []
  }
}

export function saveDraftsToStorage(workspaceSlug: string, drafts: DraftItem[]): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(getDraftsStorageKey(workspaceSlug), JSON.stringify(drafts))
    window.dispatchEvent(new Event(DRAFTS_EVENT))
  } catch {
    // Ignore storage quota errors silently; caller holds state
  }
}

export function createDraftId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function formatShortDate(dateValue: string | null): string {
  if (!dateValue) return ""
  const normalized = dateValue.length === 10 ? `${dateValue}T00:00:00` : dateValue
  const parsed = new Date(normalized)
  if (Number.isNaN(parsed.getTime())) return dateValue
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

export function toIsoDateTime(dateValue: string | null): string | null {
  if (!dateValue) return null
  if (dateValue.includes("T")) {
    const d = new Date(dateValue)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  const d = new Date(`${dateValue}T00:00:00.000Z`)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export function getMemberName(member?: DraftMember): string {
  if (!member) return "Unknown"
  return member.user?.display_name || member.user?.email || member.user_id.slice(0, 6)
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function pickDefaultStateId(states: DraftState[]): string {
  if (states.length === 0) return ""
  const backlog = states.find((s) => s.group === "backlog")
  if (backlog) return backlog.id
  const markedDefault = states.find((s) => s.is_default)
  if (markedDefault) return markedDefault.id
  return states[0].id
}
