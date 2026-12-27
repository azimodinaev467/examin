"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import {
  ArrowUpDown,
  CalendarCheck,
  Check,
  Contrast,
  Copy,
  LayoutGrid,
  List,
  Lock,
  MoreHorizontal,
  PenLine,
  Plus,
  Search,
  Send,
  SlidersHorizontal,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react"
import {
  useAddIssuesToCycleMutation,
  useAddIssuesToModuleMutation,
  useCreateIssueMutation,
  useGetCyclesQuery,
  useGetIssuesQuery,
  useGetLabelsQuery,
  useGetModulesQuery,
  useGetStatesQuery,
  useGetWsMembersQuery,
} from "@/store/projectApi"
import DraftsModal, { getApiErrorMessage, PriorityIcon, StateGroupIcon } from "./DraftsModal"
import {
  createDraftId,
  formatShortDate,
  getInitials,
  getMemberName,
  parseRawDrafts,
  PRIORITY_META,
  PRIORITY_OPTIONS,
  readRawDraftsSnapshot,
  saveDraftsToStorage,
  subscribeDraftsStorage,
  toIsoDateTime,
  type DraftCycleRef,
  type DraftIssueRef,
  type DraftItem,
  type DraftLabel,
  type DraftMember,
  type DraftModuleRef,
  type DraftPriority,
  type DraftProject,
  type DraftState,
} from "./draftUtils"

interface DraftsTabProps {
  workspaceSlug: string
  projectId: string
  projects?: DraftProject[]
  onDraftsCountChange?: (count: number) => void
}

type SortKey = "newest" | "due_date" | "priority" | "title"
type DueFilterKey = "all" | "has_due" | "overdue" | "no_due"
type ViewMode = "list" | "grid"

interface MoveConfirmModalProps {
  workspaceSlug: string
  draft: DraftItem
  projects: DraftProject[]
  defaultProjectId: string
  submitting: boolean
  errorMessage: string
  onCancel: () => void
  onConfirm: (draft: DraftItem, targetProjectId: string, targetStateId: string) => void
}

function MoveToProjectModal({
  workspaceSlug,
  draft,
  projects,
  defaultProjectId,
  submitting,
  errorMessage,
  onCancel,
  onConfirm,
}: MoveConfirmModalProps) {
  const defaultProjId = draft.project_id || defaultProjectId || projects[0]?.id || ""
  const [targetProjectId, setTargetProjectId] = useState(defaultProjId)
  const [targetStateId, setTargetStateId] = useState(draft.state_id || "")

  const effectiveProjectId = targetProjectId || defaultProjId

  const { data: statesData = [] } = useGetStatesQuery(
    { workspaceSlug, projectId: effectiveProjectId },
    { skip: !effectiveProjectId }
  )
  const states = statesData as DraftState[]

  const resolvedState =
    states.find((s) => s.id === targetStateId) ||
    states.find((s) => s.group === "backlog") ||
    states[0]

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onCancel()
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl border border-[#2a2a30] bg-[#161618] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">Move to project</h3>
            <p className="mt-1 text-xs text-neutral-400">
              Черновик станет обычной задачей и будет виден участникам проекта.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="rounded p-1 text-neutral-400 hover:bg-[#242429] hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-lg border border-[#26262b] bg-[#121214] px-3 py-2.5">
            <p className="text-sm font-medium text-neutral-100">{draft.title}</p>
            {draft.description && (
              <p className="mt-1 line-clamp-2 text-xs text-neutral-400">{draft.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-neutral-400">
              <span>Project</span>
              <select
                value={effectiveProjectId}
                onChange={(event) => {
                  setTargetProjectId(event.target.value)
                  setTargetStateId("")
                }}
                className="w-full rounded-lg border border-[#303038] bg-[#111114] px-2.5 py-2 text-sm text-neutral-100 outline-none focus:border-[#389be0]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.identifier})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs text-neutral-400">
              <span>State</span>
              <select
                value={resolvedState?.id || ""}
                onChange={(event) => setTargetStateId(event.target.value)}
                disabled={states.length === 0}
                className="w-full rounded-lg border border-[#303038] bg-[#111114] px-2.5 py-2 text-sm text-neutral-100 outline-none focus:border-[#389be0] disabled:opacity-50"
              >
                {states.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px] text-neutral-300">
            <span className="inline-flex items-center gap-1 rounded border border-[#2a2a30] bg-[#1b1b20] px-2 py-0.5">
              <PriorityIcon priority={draft.priority} size={12} />
              {PRIORITY_META[draft.priority].label}
            </span>
            {draft.assignee_ids.length > 0 && (
              <span className="rounded border border-[#2a2a30] bg-[#1b1b20] px-2 py-0.5">
                {draft.assignee_ids.length} assignees
              </span>
            )}
            {draft.label_ids.length > 0 && (
              <span className="rounded border border-[#2a2a30] bg-[#1b1b20] px-2 py-0.5">
                {draft.label_ids.length} labels
              </span>
            )}
            {draft.due_date && (
              <span className="rounded border border-[#2a2a30] bg-[#1b1b20] px-2 py-0.5">
                Due {formatShortDate(draft.due_date)}
              </span>
            )}
            {draft.parent_id && (
              <span className="rounded border border-[#2a2a30] bg-[#1b1b20] px-2 py-0.5">
                Sub-issue
              </span>
            )}
            {draft.cycle_id && (
              <span className="rounded border border-[#2a2a30] bg-[#1b1b20] px-2 py-0.5">
                + Cycle
              </span>
            )}
            {draft.module_id && (
              <span className="rounded border border-[#2a2a30] bg-[#1b1b20] px-2 py-0.5">
                + Module
              </span>
            )}
          </div>

          {errorMessage && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {errorMessage}
            </p>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="rounded-lg border border-[#303036] bg-[#1c1c20] px-3.5 py-2 text-sm text-neutral-200 hover:bg-[#25252b] disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting || !effectiveProjectId || !resolvedState}
            onClick={() => {
              if (!resolvedState) return
              onConfirm(draft, effectiveProjectId, resolvedState.id)
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#389be0] px-3.5 py-2 text-sm font-medium text-[#081218] hover:bg-[#2f8ed1] disabled:opacity-50 cursor-pointer"
          >
            <Send size={14} />
            <span>{submitting ? "Moving..." : "Move to project"}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

const DraftsTab = ({
  workspaceSlug,
  projectId,
  projects = [],
  onDraftsCountChange,
}: DraftsTabProps) => {
  const effectiveProjectId = projectId || projects[0]?.id || ""
  const rawDraftsSnapshot = useSyncExternalStore(
    subscribeDraftsStorage,
    () => readRawDraftsSnapshot(workspaceSlug),
    () => "[]"
  )
  const drafts = parseRawDrafts(rawDraftsSnapshot, effectiveProjectId)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingDraft, setEditingDraft] = useState<DraftItem | null>(null)
  const [moveDraft, setMoveDraft] = useState<DraftItem | null>(null)
  const [moveSubmitting, setMoveSubmitting] = useState(false)
  const [moveError, setMoveError] = useState("")
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const [showFilters, setShowFilters] = useState(true)
  const [search, setSearch] = useState("")
  const [priorityFilter, setPriorityFilter] = useState<DraftPriority | "all">("all")
  const [dueFilter, setDueFilter] = useState<DueFilterKey>("all")
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all")
  const [labelFilter, setLabelFilter] = useState<string>("all")
  const [cycleFilter, setCycleFilter] = useState<string>("all")
  const [moduleFilter, setModuleFilter] = useState<string>("all")
  const [projectFilter, setProjectFilter] = useState<string>("all")
  const [sortBy, setSortBy] = useState<SortKey>("newest")
  const [viewMode, setViewMode] = useState<ViewMode>("list")
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [openMoreToolbar, setOpenMoreToolbar] = useState(false)

  const menuContainerRef = useRef<HTMLDivElement | null>(null)
  const moreToolbarRef = useRef<HTMLDivElement | null>(null)

  const { data: statesData = [] } = useGetStatesQuery(
    { workspaceSlug, projectId: effectiveProjectId },
    { skip: !effectiveProjectId }
  )
  const { data: membersData = [] } = useGetWsMembersQuery(workspaceSlug)
  const { data: labelsData = [] } = useGetLabelsQuery(
    { workspaceSlug, projectId: effectiveProjectId },
    { skip: !effectiveProjectId }
  )
  const { data: cyclesData = [] } = useGetCyclesQuery(
    { workspaceSlug, projectId: effectiveProjectId },
    { skip: !effectiveProjectId }
  )
  const { data: modulesData = [] } = useGetModulesQuery(
    { workspaceSlug, projectId: effectiveProjectId },
    { skip: !effectiveProjectId }
  )
  const { data: issuesResponse } = useGetIssuesQuery(
    { workspaceSlug, projectId: effectiveProjectId },
    { skip: !effectiveProjectId }
  )

  const states = statesData as DraftState[]
  const members = membersData as DraftMember[]
  const labels = labelsData as DraftLabel[]
  const cycles = cyclesData as DraftCycleRef[]
  const modules = modulesData as DraftModuleRef[]
  const issues = (issuesResponse?.data || []) as DraftIssueRef[]

  const [createIssue] = useCreateIssueMutation()
  const [addIssuesToCycle] = useAddIssuesToCycleMutation()
  const [addIssuesToModule] = useAddIssuesToModuleMutation()

  useEffect(() => {
    onDraftsCountChange?.(drafts.length)
  }, [drafts.length, onDraftsCountChange])

  useEffect(() => {
    if (!openMenuId && !openMoreToolbar) return
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (openMenuId && !menuContainerRef.current?.contains(target)) {
        setOpenMenuId(null)
      }
      if (openMoreToolbar && !moreToolbarRef.current?.contains(target)) {
        setOpenMoreToolbar(false)
      }
    }
    window.addEventListener("mousedown", onMouseDown)
    return () => window.removeEventListener("mousedown", onMouseDown)
  }, [openMenuId, openMoreToolbar])

  const persist = (next: DraftItem[]) => {
    saveDraftsToStorage(workspaceSlug, next)
  }

  const showToast = (type: "success" | "error", text: string) => {
    setBanner({ type, text })
    window.setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev))
    }, 4000)
  }

  const handleSaveDraft = (saved: DraftItem, keepOpen: boolean) => {
    const current = parseRawDrafts(readRawDraftsSnapshot(workspaceSlug), effectiveProjectId)
    const exists = current.some((item) => item.id === saved.id)
    const next = exists
      ? current.map((item) => (item.id === saved.id ? saved : item))
      : [saved, ...current]
    persist(next)
    if (!keepOpen) {
      setModalOpen(false)
      setEditingDraft(null)
    }
  }

  const handleDuplicate = (draft: DraftItem) => {
    const now = new Date().toISOString()
    const copy: DraftItem = {
      ...draft,
      id: createDraftId(),
      title: `${draft.title} (copy)`,
      created_at: now,
      updated_at: now,
    }
    persist([copy, ...drafts])
    setOpenMenuId(null)
    showToast("success", "Создана копия черновика")
  }

  const handleDelete = (id: string) => {
    persist(drafts.filter((item) => item.id !== id))
    setOpenMenuId(null)
  }

  const openCreateModal = () => {
    setEditingDraft(null)
    setModalOpen(true)
  }

  const openEditModal = (draft: DraftItem) => {
    setEditingDraft(draft)
    setOpenMenuId(null)
    setModalOpen(true)
  }

  const openMoveModal = (draft: DraftItem) => {
    setMoveError("")
    setOpenMenuId(null)
    setMoveDraft(draft)
  }

  const handleMoveFromEditModal = (draft: DraftItem) => {
    const exists = drafts.some((item) => item.id === draft.id)
    const next = exists
      ? drafts.map((item) => (item.id === draft.id ? draft : item))
      : [draft, ...drafts]
    persist(next)
    setModalOpen(false)
    setEditingDraft(null)
    openMoveModal(draft)
  }

  const handleConfirmMove = async (
    draft: DraftItem,
    targetProjectId: string,
    targetStateId: string
  ) => {
    setMoveSubmitting(true)
    setMoveError("")
    const sameProject = !draft.project_id || draft.project_id === targetProjectId
    try {
      const created = await createIssue({
        workspaceSlug,
        projectId: targetProjectId,
        title: draft.title,
        description: draft.description || undefined,
        state_id: targetStateId,
        priority: draft.priority,
        parent_id: sameProject ? draft.parent_id : null,
        assignee_ids: draft.assignee_ids.length > 0 ? draft.assignee_ids : undefined,
        label_ids: sameProject && draft.label_ids.length > 0 ? draft.label_ids : undefined,
        start_date: toIsoDateTime(draft.start_date),
        due_date: toIsoDateTime(draft.due_date),
      }).unwrap()

      const warnings: string[] = []

      if (sameProject && draft.cycle_id) {
        try {
          await addIssuesToCycle({
            workspaceSlug,
            projectId: targetProjectId,
            cycleId: draft.cycle_id,
            issue_ids: [created.id],
          }).unwrap()
        } catch {
          warnings.push("цикл")
        }
      }

      if (sameProject && draft.module_id) {
        try {
          await addIssuesToModule({
            workspaceSlug,
            projectId: targetProjectId,
            moduleId: draft.module_id,
            issue_ids: [created.id],
          }).unwrap()
        } catch {
          warnings.push("модуль")
        }
      }

      persist(drafts.filter((item) => item.id !== draft.id))
      setMoveDraft(null)

      const proj = projects.find((p) => p.id === targetProjectId)
      const code = proj && created.sequence_id ? `${proj.identifier}-${created.sequence_id}` : ""
      if (warnings.length > 0) {
        showToast(
          "error",
          `Задача ${code} создана, но не удалось привязать: ${warnings.join(", ")}`
        )
      } else {
        showToast("success", `Перенесено в проект${code ? `: ${code}` : ""}`)
      }
    } catch (err) {
      setMoveError(getApiErrorMessage(err))
    } finally {
      setMoveSubmitting(false)
    }
  }

  const todayStr = new Date().toISOString().slice(0, 10)

  const hasActiveFilters =
    search.trim().length > 0 ||
    priorityFilter !== "all" ||
    dueFilter !== "all" ||
    assigneeFilter !== "all" ||
    labelFilter !== "all" ||
    cycleFilter !== "all" ||
    moduleFilter !== "all" ||
    projectFilter !== "all"

  const clearFilters = () => {
    setSearch("")
    setPriorityFilter("all")
    setDueFilter("all")
    setAssigneeFilter("all")
    setLabelFilter("all")
    setCycleFilter("all")
    setModuleFilter("all")
    setProjectFilter("all")
  }

  const filteredDrafts = drafts
    .filter((draft) => {
      const q = search.trim().toLowerCase()
      if (
        q &&
        !draft.title.toLowerCase().includes(q) &&
        !draft.description.toLowerCase().includes(q)
      ) {
        return false
      }
      if (priorityFilter !== "all" && draft.priority !== priorityFilter) return false
      if (dueFilter === "has_due" && !draft.due_date) return false
      if (dueFilter === "no_due" && draft.due_date) return false
      if (dueFilter === "overdue" && (!draft.due_date || draft.due_date.slice(0, 10) >= todayStr)) {
        return false
      }
      if (assigneeFilter !== "all" && !draft.assignee_ids.includes(assigneeFilter)) return false
      if (labelFilter !== "all" && !draft.label_ids.includes(labelFilter)) return false
      if (cycleFilter !== "all" && draft.cycle_id !== cycleFilter) return false
      if (moduleFilter !== "all" && draft.module_id !== moduleFilter) return false
      if (projectFilter !== "all" && draft.project_id !== projectFilter) return false
      return true
    })
    .slice()
    .sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title)
      if (sortBy === "priority") return PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank
      if (sortBy === "due_date") {
        if (!a.due_date && !b.due_date) return 0
        if (!a.due_date) return 1
        if (!b.due_date) return -1
        return a.due_date.localeCompare(b.due_date)
      }
      return b.created_at.localeCompare(a.created_at)
    })

  const stateMap = new Map(states.map((s) => [s.id, s]))
  const memberMap = new Map(members.map((m) => [m.user_id, m]))
  const labelMap = new Map(labels.map((l) => [l.id, l]))
  const cycleMap = new Map(cycles.map((c) => [c.id, c]))
  const moduleMap = new Map(modules.map((m) => [m.id, m]))
  const issueMap = new Map(issues.map((i) => [i.id, i]))
  const projectMap = new Map(projects.map((p) => [p.id, p]))

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      {/* Top Drafts Header matching Plane */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242428] pb-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            title="Toggle filters"
            className={`flex h-8 w-8 items-center justify-center rounded-md border text-neutral-300 cursor-pointer ${
              showFilters
                ? "border-[#32323a] bg-[#202026] text-white"
                : "border-[#26262c] bg-[#161618] hover:bg-[#1e1e23]"
            }`}
          >
            <SlidersHorizontal size={14} />
          </button>

          <div className="flex items-center gap-2">
            <PenLine size={16} className="text-neutral-300" />
            <h2 className="text-base font-semibold text-white">Drafts</h2>
            <span className="rounded-full bg-[#389be0]/15 px-2 py-0.5 text-xs font-medium text-[#7cc4f5]">
              {drafts.length}
            </span>
          </div>

          <span className="hidden items-center gap-1 rounded-md border border-[#26262c] bg-[#161618] px-2 py-1 text-[11px] text-neutral-400 sm:inline-flex">
            <Lock size={11} />
            <span>Private</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-[#26262c] bg-[#161618] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              className={`rounded-md p-1.5 cursor-pointer ${
                viewMode === "list" ? "bg-[#26262d] text-white" : "text-neutral-400 hover:text-white"
              }`}
            >
              <List size={14} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={`rounded-md p-1.5 cursor-pointer ${
                viewMode === "grid" ? "bg-[#26262d] text-white" : "text-neutral-400 hover:text-white"
              }`}
            >
              <LayoutGrid size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#389be0] px-3.5 py-1.5 text-sm font-medium text-[#081218] hover:bg-[#2f8ed1] cursor-pointer"
          >
            <Plus size={15} />
            <span>Draft a work item</span>
          </button>
        </div>
      </div>

      {/* Filter & Property Toolbar matching Plane */}
      {showFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Поиск черновиков..."
              className="h-8 w-full rounded-lg border border-[#2a2a31] bg-[#161618] pl-8 pr-3 text-xs text-neutral-100 placeholder:text-neutral-500 outline-none focus:border-[#389be0]"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value as DraftPriority | "all")}
            aria-label="Filter by priority"
            className="h-8 rounded-lg border border-[#2a2a31] bg-[#161618] px-2.5 text-xs text-neutral-200 outline-none focus:border-[#389be0]"
          >
            <option value="all">Priority: All</option>
            {PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Priority: {opt.label}
              </option>
            ))}
          </select>

          <label className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2a2a31] bg-[#161618] px-2.5 text-xs text-neutral-300">
            <CalendarCheck size={13} className="text-neutral-400" />
            <select
              value={dueFilter}
              onChange={(event) => setDueFilter(event.target.value as DueFilterKey)}
              aria-label="Filter by due date"
              className="bg-transparent text-xs text-neutral-200 outline-none"
            >
              <option value="all" className="bg-[#161618]">
                Due date
              </option>
              <option value="has_due" className="bg-[#161618]">
                With due date
              </option>
              <option value="overdue" className="bg-[#161618]">
                Overdue
              </option>
              <option value="no_due" className="bg-[#161618]">
                No due date
              </option>
            </select>
          </label>

          <label
            title="Filter by assignee"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2a2a31] bg-[#161618] px-2 text-xs text-neutral-300"
          >
            <Users size={13} className="text-neutral-400" />
            <select
              value={assigneeFilter}
              onChange={(event) => setAssigneeFilter(event.target.value)}
              aria-label="Filter by assignee"
              className="max-w-[115px] bg-transparent text-xs text-neutral-200 outline-none"
            >
              <option value="all" className="bg-[#161618]">
                All
              </option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id} className="bg-[#161618]">
                  {getMemberName(m)}
                </option>
              ))}
            </select>
          </label>

          <label
            title="Filter by module"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2a2a31] bg-[#161618] px-2 text-xs text-neutral-300"
          >
            <LayoutGrid size={13} className="text-neutral-400" />
            <select
              value={moduleFilter}
              onChange={(event) => setModuleFilter(event.target.value)}
              aria-label="Filter by module"
              className="max-w-[115px] bg-transparent text-xs text-neutral-200 outline-none"
            >
              <option value="all" className="bg-[#161618]">
                All
              </option>
              {modules.map((mod) => (
                <option key={mod.id} value={mod.id} className="bg-[#161618]">
                  {mod.name}
                </option>
              ))}
            </select>
          </label>

          <label
            title="Filter by cycle"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2a2a31] bg-[#161618] px-2 text-xs text-neutral-300"
          >
            <Contrast size={13} className="text-neutral-400" />
            <select
              value={cycleFilter}
              onChange={(event) => setCycleFilter(event.target.value)}
              aria-label="Filter by cycle"
              className="max-w-[115px] bg-transparent text-xs text-neutral-200 outline-none"
            >
              <option value="all" className="bg-[#161618]">
                All
              </option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#161618]">
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          {/* More filters & sort */}
          <div ref={moreToolbarRef} className="relative">
            <button
              type="button"
              onClick={() => setOpenMoreToolbar((prev) => !prev)}
              aria-label="More filters and sort"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2a2a31] bg-[#161618] text-neutral-300 hover:bg-[#202026] cursor-pointer"
            >
              <MoreHorizontal size={14} />
            </button>

            {openMoreToolbar && (
              <div className="absolute right-0 top-full z-30 mt-1.5 w-60 space-y-3 rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-3 text-xs shadow-xl">
                {projects.length > 1 && (
                  <label className="block space-y-1 text-neutral-400">
                    <span>Project</span>
                    <select
                      value={projectFilter}
                      onChange={(event) => setProjectFilter(event.target.value)}
                      className="w-full rounded border border-[#303038] bg-[#121215] px-2 py-1.5 text-neutral-200 outline-none"
                    >
                      <option value="all">All projects</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="block space-y-1 text-neutral-400">
                  <span className="flex items-center gap-1">
                    <Tag size={12} />
                    Label
                  </span>
                  <select
                    value={labelFilter}
                    onChange={(event) => setLabelFilter(event.target.value)}
                    className="w-full rounded border border-[#303038] bg-[#121215] px-2 py-1.5 text-neutral-200 outline-none"
                  >
                    <option value="all">All labels</option>
                    {labels.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-neutral-400">
                  <span className="flex items-center gap-1">
                    <ArrowUpDown size={12} />
                    Sort by
                  </span>
                  <select
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value as SortKey)}
                    className="w-full rounded border border-[#303038] bg-[#121215] px-2 py-1.5 text-neutral-200 outline-none"
                  >
                    <option value="newest">Newest first</option>
                    <option value="due_date">Due date</option>
                    <option value="priority">Priority (high → low)</option>
                    <option value="title">Title (A → Z)</option>
                  </select>
                </label>
              </div>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-8 rounded-lg px-2.5 text-xs text-[#7cc4f5] hover:bg-[#389be0]/10 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {banner && (
        <div
          className={`flex items-center justify-between rounded-lg border px-3.5 py-2 text-xs ${
            banner.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          <span className="flex items-center gap-2">
            {banner.type === "success" && <Check size={14} />}
            {banner.text}
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Drafts List / Grid */}
      {filteredDrafts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2a2a31] bg-[#141416] px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#2a2a31] bg-[#1b1b20] text-[#7cc4f5]">
            <PenLine size={20} />
          </div>
          <p className="text-sm font-medium text-neutral-200">
            {drafts.length === 0 ? "Черновиков пока нет" : "По фильтрам ничего не найдено"}
          </p>
          <p className="mt-1 max-w-sm text-xs text-neutral-500">
            {drafts.length === 0
              ? "Сохраняйте идеи и недоделанные задачи в Drafts. Они видны только вам, пока не перенесёте их в проект."
              : "Попробуйте изменить поиск или сбросить фильтры."}
          </p>
          <button
            type="button"
            onClick={drafts.length === 0 ? openCreateModal : clearFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#389be0] px-4 py-2 text-sm font-medium text-[#081218] hover:bg-[#2f8ed1] cursor-pointer"
          >
            {drafts.length === 0 ? (
              <>
                <Plus size={15} />
                <span>Draft a work item</span>
              </>
            ) : (
              <span>Сбросить фильтры</span>
            )}
          </button>
        </div>
      ) : (
        <div
          className={
            viewMode === "grid"
              ? "grid grid-cols-1 gap-3 md:grid-cols-2"
              : "divide-y divide-[#242428] rounded-xl border border-[#242428] bg-[#161618]"
          }
        >
          {filteredDrafts.map((draft) => {
            const proj = projectMap.get(draft.project_id)
            const st = stateMap.get(draft.state_id)
            const assigned = draft.assignee_ids
              .map((id) => memberMap.get(id))
              .filter((m): m is DraftMember => Boolean(m))
            const draftLabels = draft.label_ids
              .map((id) => labelMap.get(id))
              .filter((l): l is DraftLabel => Boolean(l))
            const cycle = draft.cycle_id ? cycleMap.get(draft.cycle_id) : undefined
            const mod = draft.module_id ? moduleMap.get(draft.module_id) : undefined
            const parent = draft.parent_id ? issueMap.get(draft.parent_id) : undefined
            const isOverdue = Boolean(draft.due_date && draft.due_date.slice(0, 10) < todayStr)

            return (
              <div
                key={draft.id}
                onClick={() => openEditModal(draft)}
                className={`group relative cursor-pointer transition-colors hover:bg-[#1c1c21] ${
                  viewMode === "grid"
                    ? "flex flex-col justify-between rounded-xl border border-[#242428] bg-[#161618] p-4"
                    : "flex flex-col gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#222229] px-1.5 py-0.5 font-mono text-[10px] text-neutral-400">
                      {proj ? proj.identifier : "DRAFT"}
                    </span>
                    <p className="truncate text-sm font-medium text-neutral-100">{draft.title}</p>
                  </div>

                  {draft.description && (
                    <p className="line-clamp-1 text-xs text-neutral-400">{draft.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
                    {st && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#2a2a32] bg-[#1b1b20] px-2 py-0.5 text-neutral-200">
                        <StateGroupIcon group={st.group} color={st.color} size={12} />
                        <span>{st.name}</span>
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 rounded border border-[#2a2a32] bg-[#1b1b20] px-2 py-0.5 text-neutral-300">
                      <PriorityIcon priority={draft.priority} size={12} />
                      <span>{PRIORITY_META[draft.priority].label}</span>
                    </span>

                    {assigned.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#2a2a32] bg-[#1b1b20] px-2 py-0.5 text-neutral-300">
                        <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#389be0]/25 text-[8px] font-semibold text-[#7cc4f5]">
                          {getInitials(getMemberName(assigned[0]))}
                        </span>
                        <span className="max-w-[90px] truncate">{getMemberName(assigned[0])}</span>
                        {assigned.length > 1 && <span>+{assigned.length - 1}</span>}
                      </span>
                    )}

                    {(draft.start_date || draft.due_date) && (
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 ${
                          isOverdue
                            ? "border-red-500/30 bg-red-500/10 text-red-300"
                            : "border-[#2a2a32] bg-[#1b1b20] text-neutral-300"
                        }`}
                      >
                        <CalendarCheck size={11} />
                        <span>
                          {draft.start_date ? formatShortDate(draft.start_date) : ""}
                          {draft.start_date && draft.due_date ? " → " : ""}
                          {draft.due_date ? formatShortDate(draft.due_date) : ""}
                        </span>
                      </span>
                    )}

                    {draftLabels.slice(0, 3).map((lbl) => (
                      <span
                        key={lbl.id}
                        className="inline-flex items-center gap-1 rounded-full border border-[#2c2c34] bg-[#1b1b20] px-2 py-0.5 text-neutral-300"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: lbl.color }}
                        />
                        <span>{lbl.name}</span>
                      </span>
                    ))}

                    {parent && (
                      <span className="rounded border border-[#2a2a32] bg-[#1b1b20] px-2 py-0.5 font-mono text-neutral-400">
                        {proj ? `${proj.identifier}-` : ""}
                        {parent.sequence_id}
                      </span>
                    )}

                    {cycle && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#2a2a32] bg-[#1b1b20] px-2 py-0.5 text-neutral-300">
                        <Contrast size={11} className="text-neutral-400" />
                        <span>{cycle.name}</span>
                      </span>
                    )}

                    {mod && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#2a2a32] bg-[#1b1b20] px-2 py-0.5 text-neutral-300">
                        <LayoutGrid size={11} className="text-neutral-400" />
                        <span>{mod.name}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className={`flex shrink-0 items-center gap-1.5 ${
                    viewMode === "grid" ? "mt-3 justify-end border-t border-[#242428] pt-3" : ""
                  }`}
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => openMoveModal(draft)}
                    disabled={projects.length === 0}
                    className="inline-flex items-center gap-1 rounded-md border border-[#389be0]/35 bg-[#389be0]/10 px-2.5 py-1 text-xs font-medium text-[#7cc4f5] hover:bg-[#389be0]/20 disabled:opacity-40 cursor-pointer"
                  >
                    <Send size={12} />
                    <span>Move</span>
                  </button>

                  <div
                    ref={openMenuId === draft.id ? menuContainerRef : null}
                    className="relative"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId((prev) => (prev === draft.id ? null : draft.id))
                      }
                      aria-label="Draft actions"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-[#27272e] hover:text-white cursor-pointer"
                    >
                      <MoreHorizontal size={15} />
                    </button>

                    {openMenuId === draft.id && (
                      <div className="absolute right-0 top-full z-30 mt-1 w-44 rounded-lg border border-[#2e2e36] bg-[#1a1a1f] p-1 text-xs shadow-xl">
                        <button
                          type="button"
                          onClick={() => openEditModal(draft)}
                          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-neutral-200 hover:bg-[#26262e] cursor-pointer"
                        >
                          <PenLine size={13} className="text-neutral-400" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(draft)}
                          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-neutral-200 hover:bg-[#26262e] cursor-pointer"
                        >
                          <Copy size={13} className="text-neutral-400" />
                          <span>Make a copy</span>
                        </button>
                        <button
                          type="button"
                          disabled={projects.length === 0}
                          onClick={() => openMoveModal(draft)}
                          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[#7cc4f5] hover:bg-[#26262e] disabled:opacity-40 cursor-pointer"
                        >
                          <Send size={13} />
                          <span>Move to project</span>
                        </button>
                        <div className="my-1 border-t border-[#2a2a32]" />
                        <button
                          type="button"
                          onClick={() => handleDelete(draft.id)}
                          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 size={13} />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <p className="text-[11px] text-neutral-500">
        Черновики сохраняются локально в браузере (в backend пока нет отдельного API для Drafts).
      </p>

      <DraftsModal
        open={modalOpen}
        workspaceSlug={workspaceSlug}
        projects={projects}
        defaultProjectId={effectiveProjectId}
        editingDraft={editingDraft}
        onClose={() => {
          setModalOpen(false)
          setEditingDraft(null)
        }}
        onSave={handleSaveDraft}
        onMoveToProject={handleMoveFromEditModal}
      />

      {moveDraft && (
        <MoveToProjectModal
          key={moveDraft.id}
          workspaceSlug={workspaceSlug}
          draft={moveDraft}
          projects={projects}
          defaultProjectId={effectiveProjectId}
          submitting={moveSubmitting}
          errorMessage={moveError}
          onCancel={() => {
            if (!moveSubmitting) {
              setMoveDraft(null)
              setMoveError("")
            }
          }}
          onConfirm={handleConfirmMove}
        />
      )}
    </div>
  )
}

export default DraftsTab
