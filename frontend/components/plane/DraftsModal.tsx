"use client"

import { useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleX,
  Contrast,
  LayoutGrid,
  ListTree,
  Maximize2,
  Minimize2,
  Minus,
  Search,
  Send,
  Shapes,
  SignalHigh,
  SignalLow,
  SignalMedium,
  Sparkles,
  Tag,
  Users,
  X,
} from "lucide-react"
import {
  useGetCyclesQuery,
  useGetIssuesQuery,
  useGetLabelsQuery,
  useGetModulesQuery,
  useGetStatesQuery,
  useGetWsMembersQuery,
} from "@/store/projectApi"
import {
  createDraftId,
  formatShortDate,
  getInitials,
  getMemberName,
  PRIORITY_OPTIONS,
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

type PickerKey =
  | null
  | "project"
  | "state"
  | "priority"
  | "assignees"
  | "start_date"
  | "due_date"
  | "labels"
  | "parent"
  | "cycle"
  | "module"

interface DraftsModalProps {
  open: boolean
  workspaceSlug: string
  projects: DraftProject[]
  defaultProjectId: string
  editingDraft: DraftItem | null
  onClose: () => void
  onSave: (draft: DraftItem, keepOpen: boolean) => void
  onMoveToProject?: (draft: DraftItem) => void
}

export function StateGroupIcon({
  group,
  color,
  size = 15,
}: {
  group?: string
  color?: string
  size?: number
}) {
  const style = { color: color || "#9ca3af" }
  if (group === "unstarted") return <Circle size={size} style={style} className="shrink-0" />
  if (group === "started") return <CircleDot size={size} style={style} className="shrink-0" />
  if (group === "completed") return <CircleCheck size={size} style={style} className="shrink-0" />
  if (group === "cancelled") return <CircleX size={size} style={style} className="shrink-0" />
  return <CircleDashed size={size} style={style} className="shrink-0" />
}

export function PriorityIcon({
  priority,
  size = 14,
}: {
  priority: DraftPriority
  size?: number
}) {
  if (priority === "urgent") return <AlertTriangle size={size} className="shrink-0 text-red-400" />
  if (priority === "high") return <SignalHigh size={size} className="shrink-0 text-orange-400" />
  if (priority === "medium") return <SignalMedium size={size} className="shrink-0 text-amber-400" />
  if (priority === "low") return <SignalLow size={size} className="shrink-0 text-sky-400" />
  return <Minus size={size} className="shrink-0 text-neutral-400" />
}

function getApiErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: string; error?: { message?: string } } }).data
    if (data?.error?.message) return data.error.message
    if (data?.message) return data.message
  }
  return "Не удалось загрузить данные"
}

export default function DraftsModal(props: DraftsModalProps) {
  if (!props.open) return null
  return (
    <DraftsModalContent
      key={props.editingDraft?.id || "new-draft"}
      workspaceSlug={props.workspaceSlug}
      projects={props.projects}
      defaultProjectId={props.defaultProjectId}
      editingDraft={props.editingDraft}
      onClose={props.onClose}
      onSave={props.onSave}
      onMoveToProject={props.onMoveToProject}
    />
  )
}

function DraftsModalContent({
  workspaceSlug,
  projects,
  defaultProjectId,
  editingDraft,
  onClose,
  onSave,
  onMoveToProject,
}: Omit<DraftsModalProps, "open">) {
  const defaultProjId = defaultProjectId || projects[0]?.id || ""
  const [title, setTitle] = useState(editingDraft?.title || "")
  const [description, setDescription] = useState(editingDraft?.description || "")
  const [selectedProjectId, setSelectedProjectId] = useState(
    editingDraft?.project_id || defaultProjId
  )
  const [stateId, setStateId] = useState(editingDraft?.state_id || "")
  const [priority, setPriority] = useState<DraftPriority>(editingDraft?.priority || "none")
  const [assigneeIds, setAssigneeIds] = useState<string[]>(editingDraft?.assignee_ids || [])
  const [startDate, setStartDate] = useState<string | null>(editingDraft?.start_date || null)
  const [dueDate, setDueDate] = useState<string | null>(editingDraft?.due_date || null)
  const [labelIds, setLabelIds] = useState<string[]>(editingDraft?.label_ids || [])
  const [parentId, setParentId] = useState<string | null>(editingDraft?.parent_id || null)
  const [cycleId, setCycleId] = useState<string | null>(editingDraft?.cycle_id || null)
  const [moduleId, setModuleId] = useState<string | null>(editingDraft?.module_id || null)

  const [createMore, setCreateMore] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [propertiesOpen, setPropertiesOpen] = useState(true)
  const [activePicker, setActivePicker] = useState<PickerKey>(null)
  const [parentSearch, setParentSearch] = useState("")
  const [validationError, setValidationError] = useState("")
  const [savedNotice, setSavedNotice] = useState("")
  const [aiNoticeOpen, setAiNoticeOpen] = useState(false)

  const titleInputRef = useRef<HTMLInputElement | null>(null)
  const propertiesRef = useRef<HTMLDivElement | null>(null)
  const projectMenuRef = useRef<HTMLDivElement | null>(null)

  const isEditing = Boolean(editingDraft)
  const effectiveProjectId = selectedProjectId || defaultProjId
  const activeProject = projects.find((p) => p.id === effectiveProjectId) || projects[0]

  const { data: statesData = [] } = useGetStatesQuery(
    { workspaceSlug, projectId: effectiveProjectId },
    { skip: !effectiveProjectId }
  )
  const { data: membersData = [] } = useGetWsMembersQuery(workspaceSlug)
  const { data: labelsData = [] } = useGetLabelsQuery(
    { workspaceSlug, projectId: effectiveProjectId },
    { skip: !effectiveProjectId }
  )
  const { data: issuesResponse } = useGetIssuesQuery(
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

  const states = statesData as DraftState[]
  const members = membersData as DraftMember[]
  const labels = labelsData as DraftLabel[]
  const issues = (issuesResponse?.data || []) as DraftIssueRef[]
  const parentCandidates = issues.filter((iss) => !iss.parent_id)
  const cycles = cyclesData as DraftCycleRef[]
  const modules = modulesData as DraftModuleRef[]

  useEffect(() => {
    const timer = window.setTimeout(() => titleInputRef.current?.focus(), 30)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (activePicker) {
        setActivePicker(null)
      } else if (aiNoticeOpen) {
        setAiNoticeOpen(false)
      } else {
        onClose()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activePicker, aiNoticeOpen, onClose])

  useEffect(() => {
    if (!activePicker) return
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (activePicker === "project") {
        if (!projectMenuRef.current?.contains(target)) setActivePicker(null)
        return
      }
      if (!propertiesRef.current?.contains(target)) setActivePicker(null)
    }
    window.addEventListener("mousedown", onMouseDown)
    return () => window.removeEventListener("mousedown", onMouseDown)
  }, [activePicker])

  const resolvedState =
    states.find((s) => s.id === stateId) ||
    states.find((s) => s.group === "backlog") ||
    states[0]

  const selectedAssignees = members.filter((m) => assigneeIds.includes(m.user_id))
  const selectedLabels = labels.filter((l) => labelIds.includes(l.id))
  const selectedParent = parentCandidates.find((p) => p.id === parentId)
  const selectedCycle = cycles.find((c) => c.id === cycleId)
  const selectedModule = modules.find((m) => m.id === moduleId)

  const filteredParents = parentCandidates.filter((iss) => {
    const q = parentSearch.trim().toLowerCase()
    if (!q) return true
    const code = `${activeProject?.identifier || ""}-${iss.sequence_id}`.toLowerCase()
    return iss.title.toLowerCase().includes(q) || code.includes(q)
  })

  const togglePicker = (key: PickerKey) => {
    setActivePicker((prev) => (prev === key ? null : key))
  }

  const handleProjectSwitch = (nextProjectId: string) => {
    if (nextProjectId !== effectiveProjectId) {
      setSelectedProjectId(nextProjectId)
      setStateId("")
      setLabelIds([])
      setParentId(null)
      setCycleId(null)
      setModuleId(null)
    }
    setActivePicker(null)
  }

  const toggleAssignee = (userId: string) => {
    setAssigneeIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    )
  }

  const toggleLabel = (id: string) => {
    setLabelIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const buildDraftPayload = (): DraftItem | null => {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setValidationError("Введите название черновика")
      titleInputRef.current?.focus()
      return null
    }
    if (startDate && dueDate && dueDate < startDate) {
      setValidationError("Due date не может быть раньше Start date")
      return null
    }
    const now = new Date().toISOString()
    return {
      id: editingDraft?.id || createDraftId(),
      title: trimmedTitle,
      description,
      project_id: effectiveProjectId,
      state_id: resolvedState?.id || stateId,
      priority,
      assignee_ids: assigneeIds,
      start_date: startDate,
      due_date: dueDate,
      label_ids: labelIds,
      parent_id: parentId,
      cycle_id: cycleId,
      module_id: moduleId,
      created_at: editingDraft?.created_at || now,
      updated_at: now,
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setValidationError("")
    const payload = buildDraftPayload()
    if (!payload) return
    const keepOpen = !isEditing && createMore
    onSave(payload, keepOpen)
    if (keepOpen) {
      setTitle("")
      setDescription("")
      setSavedNotice("Saved to Drafts")
      window.setTimeout(() => setSavedNotice(""), 2000)
      window.setTimeout(() => titleInputRef.current?.focus(), 20)
    }
  }

  const handleMoveClick = () => {
    if (!onMoveToProject) return
    setValidationError("")
    const payload = buildDraftPayload()
    if (!payload) return
    onMoveToProject(payload)
  }

  const priorityLabel =
    PRIORITY_OPTIONS.find((item) => item.value === priority)?.label || "None"

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="draft-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className={`flex flex-col rounded-xl border border-[#28282d] bg-[#161618] shadow-2xl transition-all duration-150 ${
          expanded
            ? "h-[94vh] w-[96vw]"
            : "max-h-[90vh] w-full max-w-[960px] md:min-h-[540px]"
        }`}
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 id="draft-modal-title" className="text-xl font-semibold tracking-tight text-white">
            {isEditing ? "Edit draft" : "Create a draft"}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-label={expanded ? "Restore modal size" : "Expand modal"}
              title={expanded ? "Restore" : "Expand"}
              className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-400 hover:bg-[#242429] hover:text-white cursor-pointer"
            >
              {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-400 hover:bg-[#242429] hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto px-6 pb-5 pt-1 md:grid-cols-[1.22fr_1fr]">
          <div className="flex min-h-[280px] flex-col">
            <div className="mb-4 flex items-center gap-2">
              <div ref={projectMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => togglePicker("project")}
                  className="flex items-center gap-2 rounded-md border border-[#2c2c32] bg-[#212126] px-2.5 py-1 text-xs font-medium text-neutral-100 hover:bg-[#29292f] cursor-pointer"
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded bg-amber-500/20 text-[10px] font-semibold text-amber-300">
                    {(activeProject?.identifier || workspaceSlug || "W").slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[180px] truncate">
                    {activeProject?.name || workspaceSlug}
                  </span>
                </button>

                {activePicker === "project" && (
                  <div className="absolute left-0 top-full z-30 mt-1.5 w-60 rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1 shadow-xl">
                    {projects.length === 0 ? (
                      <p className="px-2.5 py-2 text-xs text-neutral-500">Проектов пока нет</p>
                    ) : (
                      projects.map((project) => (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => handleProjectSwitch(project.id)}
                          className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-neutral-200 hover:bg-[#26262d] cursor-pointer"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span className="rounded bg-[#292930] px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
                              {project.identifier}
                            </span>
                            <span className="truncate">{project.name}</span>
                          </span>
                          {project.id === effectiveProjectId && (
                            <Check size={13} className="shrink-0 text-[#389be0]" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <ChevronRight size={14} className="text-neutral-500" />

              <span
                title="Work item type"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2c2c32] bg-[#1a1a1e] text-neutral-300"
              >
                <Shapes size={14} />
              </span>
            </div>

            <input
              ref={titleInputRef}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                if (validationError) setValidationError("")
              }}
              placeholder="Title"
              maxLength={500}
              className="w-full bg-transparent text-2xl font-medium tracking-tight text-white placeholder-[#76767f] caret-white outline-none"
            />

            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe your work item..."
              rows={expanded ? 14 : 9}
              className="mt-3 w-full flex-1 resize-none bg-transparent text-[15px] leading-relaxed text-neutral-200 placeholder-[#6d6d76] outline-none"
            />

            <div className="relative mt-3 flex items-center justify-between gap-3">
              <div className="min-h-5 text-xs">
                {validationError ? (
                  <span className="text-red-400">{validationError}</span>
                ) : savedNotice ? (
                  <span className="text-emerald-400">{savedNotice}</span>
                ) : null}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAiNoticeOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#303036] bg-[#1c1c20] px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-[#24242a] cursor-pointer"
                >
                  <Sparkles size={13} className="text-neutral-300" />
                  <span>AI</span>
                </button>
                {aiNoticeOpen && (
                  <div className="absolute bottom-full right-0 z-30 mb-2 w-64 rounded-lg border border-[#303036] bg-[#1b1b20] p-3 text-xs text-neutral-300 shadow-xl">
                    AI API пока не подключён к backend, поэтому автогенерация отключена.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div
            ref={propertiesRef}
            className="self-start rounded-xl border border-[#26262b] bg-[#131315] p-5"
          >
            <button
              type="button"
              onClick={() => setPropertiesOpen((prev) => !prev)}
              className="flex w-full items-center justify-between text-sm font-medium text-neutral-200 cursor-pointer"
            >
              <span>Properties</span>
              <ChevronDown
                size={16}
                className={`text-neutral-400 transition-transform ${
                  propertiesOpen ? "" : "-rotate-90"
                }`}
              />
            </button>

            {propertiesOpen && (
              <div className="mt-4 space-y-1 text-sm">
                {/* State */}
                <div className="relative grid grid-cols-[132px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <CircleDot size={15} className="shrink-0" />
                    <span>State</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePicker("state")}
                    disabled={!effectiveProjectId}
                    className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-[#202025] disabled:opacity-50 cursor-pointer"
                  >
                    {resolvedState ? (
                      <>
                        <StateGroupIcon group={resolvedState.group} color={resolvedState.color} />
                        <span className="truncate font-medium text-neutral-100">
                          {resolvedState.name}
                        </span>
                      </>
                    ) : (
                      <span className="text-neutral-500">
                        {effectiveProjectId ? "Backlog" : "Select project"}
                      </span>
                    )}
                  </button>
                  {activePicker === "state" && (
                    <div className="absolute right-0 top-full z-30 mt-1 w-60 rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1 shadow-xl">
                      {states.length === 0 ? (
                        <p className="px-2.5 py-2 text-xs text-neutral-500">Нет статусов</p>
                      ) : (
                        states.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              setStateId(st.id)
                              setActivePicker(null)
                            }}
                            className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-neutral-200 hover:bg-[#26262d] cursor-pointer"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <StateGroupIcon group={st.group} color={st.color} size={14} />
                              <span className="truncate">{st.name}</span>
                            </span>
                            {st.id === resolvedState?.id && (
                              <Check size={13} className="shrink-0 text-[#389be0]" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Priority */}
                <div className="relative grid grid-cols-[132px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <SignalHigh size={15} className="shrink-0" />
                    <span>Priority</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePicker("priority")}
                    className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-[#202025] cursor-pointer"
                  >
                    <PriorityIcon priority={priority} />
                    <span className="truncate font-medium text-neutral-100">{priorityLabel}</span>
                  </button>
                  {activePicker === "priority" && (
                    <div className="absolute right-0 top-full z-30 mt-1 w-52 rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1 shadow-xl">
                      {PRIORITY_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setPriority(opt.value)
                            setActivePicker(null)
                          }}
                          className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-neutral-200 hover:bg-[#26262d] cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <PriorityIcon priority={opt.value} />
                            <span>{opt.label}</span>
                          </span>
                          {priority === opt.value && (
                            <Check size={13} className="shrink-0 text-[#389be0]" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Assignees */}
                <div className="relative grid grid-cols-[132px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <Users size={15} className="shrink-0" />
                    <span>Assignees</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePicker("assignees")}
                    className="flex min-w-0 flex-wrap items-center gap-1.5 rounded-md px-2 py-1 text-left hover:bg-[#202025] cursor-pointer"
                  >
                    {selectedAssignees.length === 0 ? (
                      <span className="text-[#787882]">Add assignees</span>
                    ) : (
                      selectedAssignees.slice(0, 2).map((member) => {
                        const name = getMemberName(member)
                        return (
                          <span
                            key={member.user_id}
                            className="inline-flex items-center gap-1 rounded-full bg-[#24242b] px-2 py-0.5 text-xs text-neutral-200"
                          >
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#389be0]/25 text-[9px] font-semibold text-[#7cc4f5]">
                              {getInitials(name)}
                            </span>
                            <span className="max-w-[90px] truncate">{name}</span>
                          </span>
                        )
                      })
                    )}
                    {selectedAssignees.length > 2 && (
                      <span className="text-xs text-neutral-400">
                        +{selectedAssignees.length - 2}
                      </span>
                    )}
                  </button>
                  {activePicker === "assignees" && (
                    <div className="absolute right-0 top-full z-30 mt-1 max-h-60 w-64 overflow-y-auto rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1 shadow-xl">
                      {members.length === 0 ? (
                        <p className="px-2.5 py-2 text-xs text-neutral-500">Нет участников</p>
                      ) : (
                        members.map((member) => {
                          const name = getMemberName(member)
                          const checked = assigneeIds.includes(member.user_id)
                          return (
                            <button
                              key={member.user_id}
                              type="button"
                              onClick={() => toggleAssignee(member.user_id)}
                              className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-neutral-200 hover:bg-[#26262d] cursor-pointer"
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2c2c34] text-[10px] font-semibold text-neutral-200">
                                  {getInitials(name)}
                                </span>
                                <span className="truncate">{name}</span>
                              </span>
                              {checked && <Check size={13} className="shrink-0 text-[#389be0]" />}
                            </button>
                          )
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* Start date */}
                <div className="relative grid grid-cols-[132px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <Calendar size={15} className="shrink-0" />
                    <span>Start date</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePicker("start_date")}
                      className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-[#202025] cursor-pointer"
                    >
                      <span className={startDate ? "text-neutral-100" : "text-[#787882]"}>
                        {startDate ? formatShortDate(startDate) : "Add start date"}
                      </span>
                    </button>
                    {startDate && (
                      <button
                        type="button"
                        onClick={() => setStartDate(null)}
                        aria-label="Clear start date"
                        className="rounded p-1 text-neutral-500 hover:text-neutral-200 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  {activePicker === "start_date" && (
                    <div className="absolute right-0 top-full z-30 mt-1 w-60 rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-3 shadow-xl">
                      <input
                        type="date"
                        value={startDate ? startDate.slice(0, 10) : ""}
                        onChange={(event) => {
                          setStartDate(event.target.value || null)
                          setActivePicker(null)
                        }}
                        className="w-full rounded-md border border-[#303038] bg-[#111114] px-2.5 py-1.5 text-xs text-neutral-100 outline-none focus:border-[#389be0]"
                      />
                    </div>
                  )}
                </div>

                {/* Due date */}
                <div className="relative grid grid-cols-[132px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <CalendarCheck size={15} className="shrink-0" />
                    <span>Due date</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePicker("due_date")}
                      className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-[#202025] cursor-pointer"
                    >
                      <span className={dueDate ? "text-neutral-100" : "text-[#787882]"}>
                        {dueDate ? formatShortDate(dueDate) : "Add due date"}
                      </span>
                    </button>
                    {dueDate && (
                      <button
                        type="button"
                        onClick={() => setDueDate(null)}
                        aria-label="Clear due date"
                        className="rounded p-1 text-neutral-500 hover:text-neutral-200 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  {activePicker === "due_date" && (
                    <div className="absolute right-0 top-full z-30 mt-1 w-60 rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-3 shadow-xl">
                      <input
                        type="date"
                        value={dueDate ? dueDate.slice(0, 10) : ""}
                        onChange={(event) => {
                          setDueDate(event.target.value || null)
                          setActivePicker(null)
                        }}
                        className="w-full rounded-md border border-[#303038] bg-[#111114] px-2.5 py-1.5 text-xs text-neutral-100 outline-none focus:border-[#389be0]"
                      />
                    </div>
                  )}
                </div>

                {/* Labels */}
                <div className="relative grid grid-cols-[132px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <Tag size={15} className="shrink-0" />
                    <span>Labels</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePicker("labels")}
                    disabled={!effectiveProjectId}
                    className="flex min-w-0 flex-wrap items-center gap-1 rounded-md px-2 py-1 text-left hover:bg-[#202025] disabled:opacity-50 cursor-pointer"
                  >
                    {selectedLabels.length === 0 ? (
                      <span className="text-[#787882]">Add labels</span>
                    ) : (
                      selectedLabels.slice(0, 2).map((lbl) => (
                        <span
                          key={lbl.id}
                          className="inline-flex items-center gap-1 rounded-full border border-[#2f2f37] bg-[#1d1d22] px-2 py-0.5 text-xs text-neutral-200"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: lbl.color }}
                          />
                          <span className="max-w-[80px] truncate">{lbl.name}</span>
                        </span>
                      ))
                    )}
                    {selectedLabels.length > 2 && (
                      <span className="text-xs text-neutral-400">+{selectedLabels.length - 2}</span>
                    )}
                  </button>
                  {activePicker === "labels" && (
                    <div className="absolute right-0 top-full z-30 mt-1 max-h-60 w-60 overflow-y-auto rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1 shadow-xl">
                      {labels.length === 0 ? (
                        <p className="px-2.5 py-2 text-xs text-neutral-500">Нет меток в проекте</p>
                      ) : (
                        labels.map((lbl) => {
                          const checked = labelIds.includes(lbl.id)
                          return (
                            <button
                              key={lbl.id}
                              type="button"
                              onClick={() => toggleLabel(lbl.id)}
                              className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-neutral-200 hover:bg-[#26262d] cursor-pointer"
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: lbl.color }}
                                />
                                <span className="truncate">{lbl.name}</span>
                              </span>
                              {checked && <Check size={13} className="shrink-0 text-[#389be0]" />}
                            </button>
                          )
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* Parent */}
                <div className="relative grid grid-cols-[132px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <ListTree size={15} className="shrink-0" />
                    <span>Parent</span>
                  </span>
                  <div className="flex items-center gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => togglePicker("parent")}
                      disabled={!effectiveProjectId}
                      className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 py-1 text-left hover:bg-[#202025] disabled:opacity-50 cursor-pointer"
                    >
                      {selectedParent ? (
                        <span className="truncate text-neutral-100">
                          <span className="mr-1.5 font-mono text-xs text-neutral-400">
                            {activeProject?.identifier}-{selectedParent.sequence_id}
                          </span>
                          {selectedParent.title}
                        </span>
                      ) : (
                        <span className="text-[#787882]">Add parent</span>
                      )}
                    </button>
                    {selectedParent && (
                      <button
                        type="button"
                        onClick={() => setParentId(null)}
                        aria-label="Clear parent"
                        className="rounded p-1 text-neutral-500 hover:text-neutral-200 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  {activePicker === "parent" && (
                    <div className="absolute right-0 top-full z-30 mt-1 w-72 rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1.5 shadow-xl">
                      <div className="mb-1.5 flex items-center gap-1.5 rounded-md border border-[#2e2e36] bg-[#121215] px-2 py-1">
                        <Search size={12} className="text-neutral-500" />
                        <input
                          value={parentSearch}
                          onChange={(event) => setParentSearch(event.target.value)}
                          placeholder="Search issues..."
                          className="w-full bg-transparent text-xs text-neutral-100 outline-none placeholder:text-neutral-500"
                        />
                      </div>
                      <div className="max-h-52 overflow-y-auto">
                        {filteredParents.length === 0 ? (
                          <p className="px-2 py-2 text-xs text-neutral-500">Задач не найдено</p>
                        ) : (
                          filteredParents.map((iss) => (
                            <button
                              key={iss.id}
                              type="button"
                              onClick={() => {
                                setParentId(iss.id)
                                setActivePicker(null)
                              }}
                              className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs text-neutral-200 hover:bg-[#26262d] cursor-pointer"
                            >
                              <span className="truncate">
                                <span className="mr-1.5 font-mono text-[10px] text-neutral-400">
                                  {activeProject?.identifier}-{iss.sequence_id}
                                </span>
                                {iss.title}
                              </span>
                              {parentId === iss.id && (
                                <Check size={13} className="shrink-0 text-[#389be0]" />
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Cycle */}
                <div className="relative grid grid-cols-[132px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <Contrast size={15} className="shrink-0" />
                    <span>Cycle</span>
                  </span>
                  <div className="flex items-center gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => togglePicker("cycle")}
                      disabled={!effectiveProjectId}
                      className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-[#202025] disabled:opacity-50 cursor-pointer"
                    >
                      <span
                        className={`truncate ${selectedCycle ? "text-neutral-100" : "text-[#787882]"}`}
                      >
                        {selectedCycle ? selectedCycle.name : "Add to cycle"}
                      </span>
                    </button>
                    {selectedCycle && (
                      <button
                        type="button"
                        onClick={() => setCycleId(null)}
                        aria-label="Clear cycle"
                        className="rounded p-1 text-neutral-500 hover:text-neutral-200 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  {activePicker === "cycle" && (
                    <div className="absolute right-0 top-full z-30 mt-1 max-h-56 w-60 overflow-y-auto rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1 shadow-xl">
                      {cycles.length === 0 ? (
                        <p className="px-2.5 py-2 text-xs text-neutral-500">Нет циклов</p>
                      ) : (
                        cycles.map((cycle) => (
                          <button
                            key={cycle.id}
                            type="button"
                            onClick={() => {
                              setCycleId(cycle.id)
                              setActivePicker(null)
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-200 hover:bg-[#26262d] cursor-pointer"
                          >
                            <span className="truncate">{cycle.name}</span>
                            {cycleId === cycle.id && (
                              <Check size={13} className="shrink-0 text-[#389be0]" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Module */}
                <div className="relative grid grid-cols-[132px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <LayoutGrid size={15} className="shrink-0" />
                    <span>Module</span>
                  </span>
                  <div className="flex items-center gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => togglePicker("module")}
                      disabled={!effectiveProjectId}
                      className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-[#202025] disabled:opacity-50 cursor-pointer"
                    >
                      <span
                        className={`truncate ${selectedModule ? "text-neutral-100" : "text-[#787882]"}`}
                      >
                        {selectedModule ? selectedModule.name : "Add to module"}
                      </span>
                    </button>
                    {selectedModule && (
                      <button
                        type="button"
                        onClick={() => setModuleId(null)}
                        aria-label="Clear module"
                        className="rounded p-1 text-neutral-500 hover:text-neutral-200 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  {activePicker === "module" && (
                    <div className="absolute right-0 top-full z-30 mt-1 max-h-56 w-60 overflow-y-auto rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1 shadow-xl">
                      {modules.length === 0 ? (
                        <p className="px-2.5 py-2 text-xs text-neutral-500">Нет модулей</p>
                      ) : (
                        modules.map((mod) => (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => {
                              setModuleId(mod.id)
                              setActivePicker(null)
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-200 hover:bg-[#26262d] cursor-pointer"
                          >
                            <span className="truncate">{mod.name}</span>
                            {moduleId === mod.id && (
                              <Check size={13} className="shrink-0 text-[#389be0]" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#26262b] px-6 py-4">
          {!isEditing ? (
            <button
              type="button"
              role="switch"
              aria-checked={createMore}
              onClick={() => setCreateMore((prev) => !prev)}
              className="flex items-center gap-2.5 text-sm text-neutral-200 cursor-pointer"
            >
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  createMore ? "bg-[#389be0]" : "bg-[#3c3c44]"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    createMore ? "translate-x-[18px]" : "translate-x-[3px]"
                  }`}
                />
              </span>
              <span>Create more</span>
            </button>
          ) : (
            <span className="text-xs text-neutral-500">
              Private draft — visible only to you until moved to project
            </span>
          )}

          <div className="flex items-center gap-2.5">
            {isEditing && onMoveToProject && (
              <button
                type="button"
                onClick={handleMoveClick}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#389be0]/40 bg-[#389be0]/10 px-3.5 py-2 text-sm font-medium text-[#7cc4f5] hover:bg-[#389be0]/20 cursor-pointer"
              >
                <Send size={14} />
                <span>Move to project</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#303036] bg-[#1c1c20] px-4 py-2 text-sm font-medium text-neutral-200 hover:bg-[#25252b] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#389be0] px-4 py-2 text-sm font-medium text-[#081218] hover:bg-[#2f8ed1] cursor-pointer"
            >
              {isEditing ? "Save changes" : "Save to Drafts"}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

export { getApiErrorMessage }
