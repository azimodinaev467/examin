"use client"

import { useEffect, useRef, useState } from "react"
import {
  Calendar,
  CalendarCheck,
  Check,
  ChevronDown,
  CircleDot,
  Contrast,
  LayoutGrid,
  ListTree,
  Maximize2,
  Minimize2,
  Search,
  SignalHigh,
  Sparkles,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react"
import {
  useAddIssueAssigneeMutation,
  useAddIssueLabelMutation,
  useAddIssuesToCycleMutation,
  useAddIssuesToModuleMutation,
  useDeleteIssueMutation,
  useGetCyclesQuery,
  useGetIssuesQuery,
  useGetLabelsQuery,
  useGetModulesQuery,
  useGetStatesQuery,
  useGetWsMembersQuery,
  useRemoveIssueAssigneeMutation,
  useRemoveIssueFromCycleMutation,
  useRemoveIssueFromModuleMutation,
  useRemoveIssueLabelMutation,
  useUpdateIssueMutation,
} from "@/store/projectApi"
import { getApiErrorMessage, PriorityIcon, StateGroupIcon } from "./DraftsModal"
import {
  formatShortDate,
  getInitials,
  getMemberName,
  PRIORITY_OPTIONS,
  toIsoDateTime,
  type DraftCycleRef,
  type DraftIssueRef,
  type DraftLabel,
  type DraftMember,
  type DraftModuleRef,
  type DraftPriority,
  type DraftProject,
  type DraftState,
} from "./draftUtils"

export interface EditableIssue {
  id: string
  project_id?: string
  sequence_id?: number
  title: string
  description?: string | null
  state_id: string
  priority?: DraftPriority | string
  parent_id?: string | null
  cycle_id?: string | null
  start_date?: string | null
  due_date?: string | null
  assignees?: Array<{ user_id?: string; user?: { id?: string } }>
  labels?: Array<{ label_id?: string; label?: { id?: string } }>
  modules?: Array<{ module_id?: string; module?: { id?: string; name?: string } }>
}

interface IssueUpdateModalProps {
  workspaceSlug: string
  projectId: string
  project?: DraftProject
  issue: EditableIssue | null
  onClose: () => void
}

type PickerKey =
  | null
  | "state"
  | "priority"
  | "assignees"
  | "start_date"
  | "due_date"
  | "labels"
  | "parent"
  | "cycle"
  | "module"

function normalizePriority(value?: string): DraftPriority {
  if (value === "low" || value === "medium" || value === "high" || value === "urgent") {
    return value
  }
  return "none"
}

function getInitialAssigneeIds(issue: EditableIssue): string[] {
  if (!Array.isArray(issue.assignees)) return []
  return issue.assignees
    .map((item) => item.user_id || item.user?.id || "")
    .filter(Boolean)
}

function getInitialLabelIds(issue: EditableIssue): string[] {
  if (!Array.isArray(issue.labels)) return []
  return issue.labels
    .map((item) => item.label_id || item.label?.id || "")
    .filter(Boolean)
}

function getInitialModuleIds(issue: EditableIssue): string[] {
  if (!Array.isArray(issue.modules)) return []
  return issue.modules
    .map((item) => item.module_id || item.module?.id || "")
    .filter(Boolean)
}

function toDateInputValue(value?: string | null): string | null {
  if (!value) return null
  return value.slice(0, 10)
}

export default function IssueUpdateModal(props: IssueUpdateModalProps) {
  if (!props.issue) return null
  return (
    <IssueUpdateModalContent
      key={props.issue.id}
      workspaceSlug={props.workspaceSlug}
      projectId={props.projectId}
      project={props.project}
      issue={props.issue}
      onClose={props.onClose}
    />
  )
}

function IssueUpdateModalContent({
  workspaceSlug,
  projectId,
  project,
  issue,
  onClose,
}: Omit<IssueUpdateModalProps, "issue"> & { issue: EditableIssue }) {
  const initialAssigneeIds = getInitialAssigneeIds(issue)
  const initialLabelIds = getInitialLabelIds(issue)
  const initialModuleIds = getInitialModuleIds(issue)
  const initialCycleId = issue.cycle_id || null
  const initialStartDate = toDateInputValue(issue.start_date)
  const initialDueDate = toDateInputValue(issue.due_date)
  const initialPriority = normalizePriority(issue.priority)

  const [title, setTitle] = useState(issue.title || "")
  const [description, setDescription] = useState(issue.description || "")
  const [stateId, setStateId] = useState(issue.state_id || "")
  const [priority, setPriority] = useState<DraftPriority>(initialPriority)
  const [assigneeIds, setAssigneeIds] = useState<string[]>(initialAssigneeIds)
  const [startDate, setStartDate] = useState<string | null>(initialStartDate)
  const [dueDate, setDueDate] = useState<string | null>(initialDueDate)
  const [labelIds, setLabelIds] = useState<string[]>(initialLabelIds)
  const [parentId, setParentId] = useState<string | null>(issue.parent_id || null)
  const [cycleId, setCycleId] = useState<string | null>(initialCycleId)
  const [moduleIds, setModuleIds] = useState<string[]>(initialModuleIds)

  const [expanded, setExpanded] = useState(false)
  const [propertiesOpen, setPropertiesOpen] = useState(true)
  const [activePicker, setActivePicker] = useState<PickerKey>(null)
  const [parentSearch, setParentSearch] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [aiNoticeOpen, setAiNoticeOpen] = useState(false)

  const propertiesRef = useRef<HTMLDivElement | null>(null)

  const { data: statesData = [] } = useGetStatesQuery(
    { workspaceSlug, projectId },
    { skip: !projectId }
  )
  const { data: membersData = [] } = useGetWsMembersQuery(workspaceSlug)
  const { data: labelsData = [] } = useGetLabelsQuery(
    { workspaceSlug, projectId },
    { skip: !projectId }
  )
  const { data: issuesResponse } = useGetIssuesQuery(
    { workspaceSlug, projectId },
    { skip: !projectId }
  )
  const { data: cyclesData = [] } = useGetCyclesQuery(
    { workspaceSlug, projectId },
    { skip: !projectId }
  )
  const { data: modulesData = [] } = useGetModulesQuery(
    { workspaceSlug, projectId },
    { skip: !projectId }
  )

  const [updateIssue] = useUpdateIssueMutation()
  const [deleteIssue] = useDeleteIssueMutation()
  const [addIssueAssignee] = useAddIssueAssigneeMutation()
  const [removeIssueAssignee] = useRemoveIssueAssigneeMutation()
  const [addIssueLabel] = useAddIssueLabelMutation()
  const [removeIssueLabel] = useRemoveIssueLabelMutation()
  const [addIssuesToCycle] = useAddIssuesToCycleMutation()
  const [removeIssueFromCycle] = useRemoveIssueFromCycleMutation()
  const [addIssuesToModule] = useAddIssuesToModuleMutation()
  const [removeIssueFromModule] = useRemoveIssueFromModuleMutation()

  const states = statesData as DraftState[]
  const members = membersData as DraftMember[]
  const labels = labelsData as DraftLabel[]
  const allIssues = (issuesResponse?.data || []) as DraftIssueRef[]
  const parentCandidates = allIssues.filter((item) => item.id !== issue.id && !item.parent_id)
  const cycles = cyclesData as DraftCycleRef[]
  const modules = modulesData as DraftModuleRef[]

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (activePicker) {
        setActivePicker(null)
      } else if (aiNoticeOpen) {
        setAiNoticeOpen(false)
      } else if (!saving && !deleting) {
        onClose()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activePicker, aiNoticeOpen, saving, deleting, onClose])

  useEffect(() => {
    if (!activePicker) return
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (!propertiesRef.current?.contains(target)) setActivePicker(null)
    }
    window.addEventListener("mousedown", onMouseDown)
    return () => window.removeEventListener("mousedown", onMouseDown)
  }, [activePicker])

  const resolvedState =
    states.find((s) => s.id === stateId) ||
    states.find((s) => s.id === issue.state_id) ||
    states[0]

  const selectedAssignees = members.filter((m) => assigneeIds.includes(m.user_id))
  const selectedLabels = labels.filter((l) => labelIds.includes(l.id))
  const selectedParent = parentCandidates.find((p) => p.id === parentId)
  const selectedCycle = cycles.find((c) => c.id === cycleId)
  const selectedModules = modules.filter((m) => moduleIds.includes(m.id))

  const filteredParents = parentCandidates.filter((item) => {
    const q = parentSearch.trim().toLowerCase()
    if (!q) return true
    const code = `${project?.identifier || ""}-${item.sequence_id}`.toLowerCase()
    return item.title.toLowerCase().includes(q) || code.includes(q)
  })

  const togglePicker = (key: PickerKey) => {
    setActivePicker((prev) => (prev === key ? null : key))
  }

  const toggleAssignee = (userId: string) => {
    setAssigneeIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    )
  }

  const toggleLabel = (id: string) => {
    setLabelIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const toggleModule = (id: string) => {
    setModuleIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setErrorMessage("Введите название задачи")
      return
    }
    if (startDate && dueDate && dueDate < startDate) {
      setErrorMessage("Due date не может быть раньше Start date")
      return
    }

    setSaving(true)
    setErrorMessage("")
    try {
      const scalarPatch: {
        title?: string
        description?: string | null
        state_id?: string
        priority?: string
        parent_id?: string | null
        start_date?: string | null
        due_date?: string | null
      } = {}

      if (trimmedTitle !== issue.title) scalarPatch.title = trimmedTitle
      if (description !== (issue.description || "")) {
        scalarPatch.description = description || null
      }
      if (resolvedState?.id && resolvedState.id !== issue.state_id) {
        scalarPatch.state_id = resolvedState.id
      }
      if (priority !== initialPriority) scalarPatch.priority = priority
      if (parentId !== (issue.parent_id || null)) scalarPatch.parent_id = parentId
      if (startDate !== initialStartDate) scalarPatch.start_date = toIsoDateTime(startDate)
      if (dueDate !== initialDueDate) scalarPatch.due_date = toIsoDateTime(dueDate)

      const requests: Promise<unknown>[] = []

      if (Object.keys(scalarPatch).length > 0) {
        requests.push(
          updateIssue({
            workspaceSlug,
            projectId,
            issueId: issue.id,
            ...scalarPatch,
          }).unwrap()
        )
      }

      const addedAssignees = assigneeIds.filter((id) => !initialAssigneeIds.includes(id))
      const removedAssignees = initialAssigneeIds.filter((id) => !assigneeIds.includes(id))
      for (const userId of addedAssignees) {
        requests.push(
          addIssueAssignee({ workspaceSlug, projectId, issueId: issue.id, user_id: userId }).unwrap()
        )
      }
      for (const userId of removedAssignees) {
        requests.push(
          removeIssueAssignee({ workspaceSlug, projectId, issueId: issue.id, userId }).unwrap()
        )
      }

      const addedLabels = labelIds.filter((id) => !initialLabelIds.includes(id))
      const removedLabels = initialLabelIds.filter((id) => !labelIds.includes(id))
      for (const labelId of addedLabels) {
        requests.push(
          addIssueLabel({ workspaceSlug, projectId, issueId: issue.id, label_id: labelId }).unwrap()
        )
      }
      for (const labelId of removedLabels) {
        requests.push(
          removeIssueLabel({ workspaceSlug, projectId, issueId: issue.id, labelId }).unwrap()
        )
      }

      if (cycleId !== initialCycleId) {
        if (cycleId) {
          requests.push(
            addIssuesToCycle({
              workspaceSlug,
              projectId,
              cycleId,
              issue_ids: [issue.id],
            }).unwrap()
          )
        } else if (initialCycleId) {
          requests.push(
            removeIssueFromCycle({
              workspaceSlug,
              projectId,
              cycleId: initialCycleId,
              issueId: issue.id,
            }).unwrap()
          )
        }
      }

      const addedModules = moduleIds.filter((id) => !initialModuleIds.includes(id))
      const removedModules = initialModuleIds.filter((id) => !moduleIds.includes(id))
      for (const moduleId of addedModules) {
        requests.push(
          addIssuesToModule({
            workspaceSlug,
            projectId,
            moduleId,
            issue_ids: [issue.id],
          }).unwrap()
        )
      }
      for (const moduleId of removedModules) {
        requests.push(
          removeIssueFromModule({
            workspaceSlug,
            projectId,
            moduleId,
            issueId: issue.id,
          }).unwrap()
        )
      }

      if (requests.length > 0) {
        await Promise.all(requests)
      }
      onClose()
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    setErrorMessage("")
    try {
      await deleteIssue({ workspaceSlug, projectId, issueId: issue.id }).unwrap()
      onClose()
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  const priorityLabel = PRIORITY_OPTIONS.find((item) => item.value === priority)?.label || "None"

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving && !deleting) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-update-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className={`flex flex-col rounded-xl border border-[#28282d] bg-[#161618] shadow-2xl transition-all duration-150 ${
          expanded
            ? "h-[94vh] w-[96vw]"
            : "max-h-[90vh] w-full max-w-[980px] md:min-h-[540px]"
        }`}
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 id="issue-update-modal-title" className="text-xl font-semibold tracking-tight text-white">
            Update
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-label={expanded ? "Restore modal size" : "Expand modal"}
              className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-400 hover:bg-[#242429] hover:text-white cursor-pointer"
            >
              {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button
              type="button"
              disabled={saving || deleting}
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-400 hover:bg-[#242429] hover:text-white disabled:opacity-50 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto px-6 pb-5 pt-1 md:grid-cols-[1.24fr_1fr]">
          {/* Left editor column */}
          <div className="flex min-h-[300px] flex-col">
            <div className="mb-4 flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-md border border-[#2c2c32] bg-[#212126] px-2.5 py-1 text-xs font-medium text-neutral-100">
                <span className="flex h-4 w-4 items-center justify-center rounded bg-amber-500/20 text-[10px] font-semibold text-amber-300">
                  {(project?.identifier || workspaceSlug || "W").slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[180px] truncate">
                  {project?.name || workspaceSlug}
                </span>
              </span>
              {issue.sequence_id !== undefined && project?.identifier && (
                <span className="rounded bg-[#1e1e24] px-2 py-0.5 font-mono text-[11px] text-neutral-400">
                  {project.identifier}-{issue.sequence_id}
                </span>
              )}
            </div>

            <input
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                if (errorMessage) setErrorMessage("")
              }}
              placeholder="Title"
              maxLength={500}
              className="w-full bg-transparent text-2xl font-semibold tracking-tight text-white placeholder-[#76767f] caret-white outline-none"
            />

            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe your work item..."
              rows={expanded ? 15 : 11}
              className="mt-3 w-full flex-1 resize-none overflow-y-auto bg-transparent text-[15px] leading-relaxed text-neutral-200 placeholder-[#6d6d76] outline-none"
            />

            <div className="relative mt-3 flex items-center justify-between gap-3">
              <div className="min-h-5 text-xs">
                {errorMessage && <span className="text-red-400">{errorMessage}</span>}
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

          {/* Right Properties card */}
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
                <div className="relative grid grid-cols-[126px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <CircleDot size={15} className="shrink-0" />
                    <span>State</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePicker("state")}
                    className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-[#202025] cursor-pointer"
                  >
                    {resolvedState ? (
                      <>
                        <StateGroupIcon group={resolvedState.group} color={resolvedState.color} />
                        <span className="truncate font-medium text-neutral-100">
                          {resolvedState.name}
                        </span>
                      </>
                    ) : (
                      <span className="text-neutral-500">Select state</span>
                    )}
                  </button>
                  {activePicker === "state" && (
                    <div className="absolute right-0 top-full z-30 mt-1 w-60 rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1 shadow-xl">
                      {states.map((st) => (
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
                      ))}
                    </div>
                  )}
                </div>

                {/* Priority */}
                <div className="relative grid grid-cols-[126px_1fr] items-center gap-2 rounded-md py-1.5">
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
                <div className="relative grid grid-cols-[126px_1fr] items-center gap-2 rounded-md py-1.5">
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
                <div className="relative grid grid-cols-[126px_1fr] items-center gap-2 rounded-md py-1.5">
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
                <div className="relative grid grid-cols-[126px_1fr] items-center gap-2 rounded-md py-1.5">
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
                <div className="relative grid grid-cols-[126px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <Tag size={15} className="shrink-0" />
                    <span>Labels</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePicker("labels")}
                    className="flex min-w-0 flex-wrap items-center gap-1 rounded-md px-2 py-1 text-left hover:bg-[#202025] cursor-pointer"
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
                <div className="relative grid grid-cols-[126px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <ListTree size={15} className="shrink-0" />
                    <span>Parent</span>
                  </span>
                  <div className="flex min-w-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePicker("parent")}
                      className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 py-1 text-left hover:bg-[#202025] cursor-pointer"
                    >
                      {selectedParent ? (
                        <span className="truncate text-neutral-100">
                          <span className="mr-1.5 font-mono text-xs text-neutral-400">
                            {project?.identifier}-{selectedParent.sequence_id}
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
                          filteredParents.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setParentId(item.id)
                                setActivePicker(null)
                              }}
                              className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs text-neutral-200 hover:bg-[#26262d] cursor-pointer"
                            >
                              <span className="truncate">
                                <span className="mr-1.5 font-mono text-[10px] text-neutral-400">
                                  {project?.identifier}-{item.sequence_id}
                                </span>
                                {item.title}
                              </span>
                              {parentId === item.id && (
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
                <div className="relative grid grid-cols-[126px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <Contrast size={15} className="shrink-0" />
                    <span>Cycle</span>
                  </span>
                  <div className="flex min-w-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePicker("cycle")}
                      className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-[#202025] cursor-pointer"
                    >
                      {selectedCycle ? (
                        <>
                          <Contrast size={14} className="shrink-0 text-amber-400" />
                          <span className="truncate font-medium text-neutral-100">
                            {selectedCycle.name}
                          </span>
                        </>
                      ) : (
                        <span className="text-[#787882]">Add to cycle</span>
                      )}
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
                    <div className="absolute right-0 top-full z-30 mt-1 max-h-56 w-64 overflow-y-auto rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1 shadow-xl">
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
                            <span className="flex min-w-0 items-center gap-2">
                              <Contrast size={13} className="shrink-0 text-amber-400" />
                              <span className="truncate">{cycle.name}</span>
                            </span>
                            {cycleId === cycle.id && (
                              <Check size={13} className="shrink-0 text-[#389be0]" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Module (multi-select with +N badge matching screenshot) */}
                <div className="relative grid grid-cols-[126px_1fr] items-center gap-2 rounded-md py-1.5">
                  <span className="flex items-center gap-2.5 text-neutral-400">
                    <LayoutGrid size={15} className="shrink-0" />
                    <span>Module</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePicker("module")}
                    className="flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-left hover:bg-[#202025] cursor-pointer"
                  >
                    {selectedModules.length === 0 ? (
                      <span className="text-[#787882]">Add to module</span>
                    ) : (
                      <>
                        <span className="inline-flex min-w-0 items-center gap-1.5 rounded-md border border-[#2c2c34] bg-[#1e1e23] px-2 py-0.5 text-xs text-neutral-200">
                          <LayoutGrid size={12} className="shrink-0 text-neutral-400" />
                          <span className="max-w-[125px] truncate">{selectedModules[0].name}</span>
                        </span>
                        {selectedModules.length > 1 && (
                          <span className="shrink-0 rounded-md border border-[#2c2c34] bg-[#1e1e23] px-1.5 py-0.5 text-[11px] font-medium text-neutral-300">
                            +{selectedModules.length - 1}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                  {activePicker === "module" && (
                    <div className="absolute right-0 top-full z-30 mt-1 max-h-56 w-64 overflow-y-auto rounded-lg border border-[#2d2d34] bg-[#1a1a1f] p-1 shadow-xl">
                      {modules.length === 0 ? (
                        <p className="px-2.5 py-2 text-xs text-neutral-500">Нет модулей</p>
                      ) : (
                        modules.map((mod) => {
                          const checked = moduleIds.includes(mod.id)
                          return (
                            <button
                              key={mod.id}
                              type="button"
                              onClick={() => toggleModule(mod.id)}
                              className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-200 hover:bg-[#26262d] cursor-pointer"
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <LayoutGrid size={13} className="shrink-0 text-neutral-400" />
                                <span className="truncate">{mod.name}</span>
                              </span>
                              {checked && <Check size={13} className="shrink-0 text-[#389be0]" />}
                            </button>
                          )
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#26262b] px-6 py-4">
          <button
            type="button"
            disabled={saving || deleting}
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
          >
            <Trash2 size={14} />
            <span>{deleting ? "Deleting..." : "Delete"}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={saving || deleting}
              onClick={onClose}
              className="rounded-lg border border-[#303036] bg-[#1c1c20] px-4 py-2 text-sm font-medium text-neutral-200 hover:bg-[#25252b] disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || deleting}
              className="rounded-lg bg-[#389be0] px-4 py-2 text-sm font-medium text-[#081218] hover:bg-[#2f8ed1] disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Updating..." : "Update"}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
