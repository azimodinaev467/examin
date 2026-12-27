"use client"

import { useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import {
  FilePlus2,
  Home,
  PenLine,
  UserRound,
  StickyNote,
  Briefcase,
  MoreHorizontal,
  ChevronDown,
  Layers,
  RefreshCw,
  BarChart3,
  Archive,
  Presentation,
  Trash2,
  Pin,
  Plus,
  LogOut,
} from "lucide-react"
import {
  useGetProjectsQuery,
  useCreateProjectMutation,
  useDeleteProjectMutation,
  useGetStatesQuery,
  useGetIssuesQuery,
  useCreateIssueMutation,
  useUpdateIssueMutation,
  useDeleteIssueMutation,
} from "@/store/projectApi"
import StatesTab from "@/components/plane/StatesTab"
import LabelsTab from "@/components/plane/LabelsTab"
import CyclesTab from "@/components/plane/CyclesTab"
import ModulesTab from "@/components/plane/ModulesTab"
import MembersTab from "@/components/plane/MembersTab"
import HomeTab from "@/components/plane/HomeTab"
import DraftsTab from "@/components/plane/DraftsTab"
import IssueUpdateModal from "@/components/plane/IssueUpdateModal"
import type { EditableIssue } from "@/components/plane/IssueUpdateModal"
import YourWorkTab from "@/components/plane/YourWorkTab"
import StickiesTab from "@/components/plane/StickiesTab"
import {
  createDraftId,
  loadDraftsFromStorage,
  parseRawDrafts,
  readRawDraftsSnapshot,
  saveDraftsToStorage,
  subscribeDraftsStorage,
  type DraftItem,
} from "@/components/plane/draftUtils"

const MORE_ITEMS = [
  { id: "labels", label: "Labels", icon: Layers },
  { id: "cycles", label: "Cycles", icon: RefreshCw },
  { id: "modules", label: "Modules", icon: BarChart3 },
  { id: "states", label: "States", icon: Archive },
  { id: "members", label: "Members", icon: Presentation },
  { id: "trash", label: "Trash", icon: Trash2 },
]

interface WorkspaceShellProps {
  workspaceSlug: string
}

interface ProjectForm {
  name: string
  identifier: string
}

interface IssueForm {
  title: string
  description: string
  state_id: string
  priority: string
}

const WorkspaceShell = ({ workspaceSlug }: WorkspaceShellProps) => {
  const router = useRouter()

  const { data: projects = [], isLoading } = useGetProjectsQuery(workspaceSlug)
  const [createProject] = useCreateProjectMutation()
  const [deleteProject] = useDeleteProjectMutation()

  const [projectId, setProjectId] = useState("")
  const activeProject = projects.find((p) => p.id === projectId) || projects[0]
  const currentProjectId = activeProject?.id || ""

  const [tab, setTab] = useState("home")
  const [view, setView] = useState("board")
  const [search, setSearch] = useState("")
  const [showMore, setShowMore] = useState(false)
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [showIssueForm, setShowIssueForm] = useState(false)
  const [showDiscardDraftPrompt, setShowDiscardDraftPrompt] = useState(false)
  const [selectedIssue, setSelectedIssue] = useState<EditableIssue | null>(null)

  const rawDraftsSnapshot = useSyncExternalStore(
    subscribeDraftsStorage,
    () => readRawDraftsSnapshot(workspaceSlug),
    () => "[]"
  )
  const draftsCount = parseRawDrafts(rawDraftsSnapshot, currentProjectId).length

  const { data: states = [] } = useGetStatesQuery(
    { workspaceSlug, projectId: currentProjectId },
    { skip: !currentProjectId }
  )
  const { data: issuesData } = useGetIssuesQuery(
    { workspaceSlug, projectId: currentProjectId, search: search || undefined },
    { skip: !currentProjectId }
  )
  const issues = issuesData?.data || []

  const [createIssue] = useCreateIssueMutation()
  const [updateIssue] = useUpdateIssueMutation()
  const [deleteIssue] = useDeleteIssueMutation()

  const projectForm = useForm<ProjectForm>()
  const issueForm = useForm<IssueForm>()

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("access_token")
    router.replace("/login")
  }

  const onCreateProject = async (data: ProjectForm) => {
    const res = await createProject({
      workspaceSlug,
      name: data.name,
      identifier: data.identifier.toUpperCase(),
    }).unwrap()
    setProjectId(res.id)
    projectForm.reset()
    setShowProjectForm(false)
    setTab("issues")
  }

  const onCreateIssue = async (data: IssueForm) => {
    await createIssue({ workspaceSlug, projectId: currentProjectId, ...data }).unwrap()
    issueForm.reset()
    setShowIssueForm(false)
    setShowDiscardDraftPrompt(false)
  }

  const requestCloseIssueForm = () => {
    const values = issueForm.getValues() as { title?: string; description?: string }
    const hasContent = Boolean(values.title?.trim() || values.description?.trim())
    if (hasContent) {
      setShowDiscardDraftPrompt(true)
    } else {
      issueForm.reset()
      setShowIssueForm(false)
    }
  }

  const savePendingIssueAsDraft = () => {
    const values = issueForm.getValues() as {
      title?: string
      description?: string
      state_id?: string
      priority?: DraftItem["priority"]
    }
    const now = new Date().toISOString()
    const newDraft: DraftItem = {
      id: createDraftId(),
      title: values.title?.trim() || "Untitled draft",
      description: values.description || "",
      project_id: currentProjectId,
      state_id: values.state_id || "",
      priority: values.priority || "medium",
      assignee_ids: [],
      start_date: null,
      due_date: null,
      label_ids: [],
      parent_id: null,
      cycle_id: null,
      module_id: null,
      created_at: now,
      updated_at: now,
    }
    const existing = loadDraftsFromStorage(workspaceSlug, currentProjectId)
    const next = [newDraft, ...existing]
    saveDraftsToStorage(workspaceSlug, next)
    issueForm.reset()
    setShowDiscardDraftPrompt(false)
    setShowIssueForm(false)
  }

  const openEditIssue = (iss: EditableIssue) => {
    setSelectedIssue(iss)
  }

  return (
    <div className="flex h-screen bg-[#111113] text-white">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r border-[#242428] bg-[#161618] p-3 flex flex-col gap-3 overflow-y-auto">
        <span className="px-2 py-1 text-base font-semibold truncate">{workspaceSlug}</span>

        <button
          onClick={() => (activeProject ? setShowIssueForm(true) : setShowProjectForm(true))}
          className="w-full flex items-center gap-2 rounded-lg border border-[#303036] bg-[#1c1c20] hover:bg-[#24242a] px-3 py-2 text-sm text-neutral-200 cursor-pointer"
        >
          <FilePlus2 size={15} className="text-neutral-400" />
          <span>New work item</span>
        </button>

        <div className="space-y-0.5">
          {[
            { id: "home", label: "Home", icon: Home },
            { id: "drafts", label: "Drafts", icon: PenLine },
            { id: "your-work", label: "Your work", icon: UserRound },
            { id: "stickies", label: "Stickies", icon: StickyNote },
          ].map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm cursor-pointer ${
                  tab === item.id ? "bg-[#2a2a2e] text-white font-medium" : "text-neutral-400 hover:bg-[#1e1e22]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={15} />
                  <span>{item.label}</span>
                </span>
                {item.id === "drafts" && draftsCount > 0 && (
                  <span className="rounded-full bg-[#389be0]/15 px-1.5 py-0.5 text-[11px] font-medium text-[#7cc4f5]">
                    {draftsCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="space-y-0.5">
          <div className="px-2.5 py-1 flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Workspace</span>
            <ChevronDown size={13} />
          </div>

          <button
            onClick={() => setTab("issues")}
            className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-neutral-400 hover:bg-[#1e1e22] cursor-pointer"
          >
            <Briefcase size={15} />
            <span>Projects</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setShowMore(!showMore)}
              className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-neutral-400 hover:bg-[#1e1e22] cursor-pointer"
            >
              <MoreHorizontal size={15} />
              <span>More</span>
            </button>

            {showMore && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1 rounded-xl border border-[#2b2b30] bg-[#18181b] p-1.5 shadow-xl">
                {MORE_ITEMS.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      onClick={() => setTab(item.id)}
                      className="flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-sm text-neutral-300 transition-colors hover:bg-[#242428] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon size={15} className="text-neutral-500" />
                        {item.label}
                      </span>
                      <Pin size={12} className="text-neutral-500" />
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-1">
          <div className="px-2.5 py-1 flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Projects</span>
            <button onClick={() => setShowProjectForm(true)} className="hover:text-white cursor-pointer">
              <Plus size={14} />
            </button>
          </div>

          {isLoading && <p className="text-xs text-neutral-500 px-2.5">Загрузка...</p>}

          {projects.map((p) => (
            <div
              key={p.id}
              onClick={() => {
                setProjectId(p.id)
                setTab("issues")
              }}
              className={`flex items-center justify-between rounded-md px-2.5 py-1.5 text-sm cursor-pointer ${
                p.id === currentProjectId ? "bg-[#242428] text-white" : "text-neutral-400 hover:bg-[#1e1e22]"
              }`}
            >
              <span className="truncate">{p.name}</span>
              <button
                onClick={async (e) => {
                  e.stopPropagation()
                  await deleteProject({ workspaceSlug, projectId: p.id })
                }}
                className="text-neutral-500 hover:text-red-400 cursor-pointer"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={() => router.push("/workspace")}
          className="text-left px-2.5 py-1 text-xs text-neutral-500 hover:text-white cursor-pointer"
        >
          ← Все workspaces
        </button>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 border-t border-[#242428] pt-3 px-2.5 text-sm text-neutral-400 hover:text-white cursor-pointer"
        >
          <LogOut size={14} />
          <span>Выйти</span>
        </button>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-12 border-b border-[#242428] px-5 flex items-center justify-between text-sm">
          <span className="capitalize font-medium">{activeProject ? `${activeProject.name} / ${tab}` : tab}</span>

          {activeProject && tab === "issues" && (
            <div className="flex items-center gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск..."
                className="h-8 w-40 rounded border border-[#2e2e34] bg-[#1a1a1e] px-2 text-xs"
              />
              <button
                onClick={() => setView(view === "board" ? "list" : "board")}
                className="h-8 rounded border border-[#2e2e34] px-2.5 text-xs cursor-pointer"
              >
                {view === "board" ? "List" : "Board"}
              </button>
              <button
                onClick={() => setShowIssueForm(true)}
                className="h-8 rounded bg-[#3b9ed6] px-3 text-xs font-medium text-[#0c1419] cursor-pointer"
              >
                + Issue
              </button>
            </div>
          )}
        </header>

        <div className="flex-1 p-5 overflow-auto">
          {tab === "stickies" ? (
            <StickiesTab workspaceSlug={workspaceSlug} />
          ) : tab === "drafts" ? (
            <DraftsTab
              workspaceSlug={workspaceSlug}
              projectId={currentProjectId}
              projects={projects}
            />
          ) : tab === "your-work" ? (
            <YourWorkTab workspaceSlug={workspaceSlug} projectId={currentProjectId} />
          ) : tab === "home" ? (
            <HomeTab
              workspaceSlug={workspaceSlug}
              projectId={currentProjectId}
              projects={projects}
              onOpenIssues={() => setTab("issues")}
              onNewIssue={() => (activeProject ? setShowIssueForm(true) : setShowProjectForm(true))}
              onEditIssue={openEditIssue}
              onMoveIssue={async (issueId, stateId) => {
                if (!currentProjectId) return
                await updateIssue({ workspaceSlug, projectId: currentProjectId, issueId, state_id: stateId })
              }}
            />
          ) : tab === "trash" ? (
            <div className="max-w-md mt-16 mx-auto text-center space-y-2">
              <h2 className="text-lg font-semibold">Trash</h2>
              <p className="text-sm text-neutral-400">
                Удалённые задачи сохраняются на сервере, но отдельного списка корзины в API пока нет.
              </p>
            </div>
          ) : !activeProject ? (
            <div className="mt-20 text-center">
              <p className="mb-3 text-neutral-400">Проектов пока нет</p>
              <button onClick={() => setShowProjectForm(true)} className="rounded-md bg-[#3b9ed6] px-4 py-2 text-sm text-[#0c1419] font-medium cursor-pointer">
                + Создать проект
              </button>
            </div>
          ) : tab === "states" ? (
            <StatesTab workspaceSlug={workspaceSlug} projectId={currentProjectId} />
          ) : tab === "labels" ? (
            <LabelsTab workspaceSlug={workspaceSlug} projectId={currentProjectId} />
          ) : tab === "cycles" ? (
            <CyclesTab workspaceSlug={workspaceSlug} projectId={currentProjectId} />
          ) : tab === "modules" ? (
            <ModulesTab workspaceSlug={workspaceSlug} projectId={currentProjectId} />
          ) : tab === "members" ? (
            <MembersTab workspaceSlug={workspaceSlug} />
          ) : view === "list" ? (
            <div className="rounded-lg border border-[#242428] bg-[#161618] divide-y divide-[#242428]">
              {issues.map((iss) => (
                <div
                  key={iss.id}
                  onClick={() => openEditIssue(iss)}
                  className="flex justify-between px-4 py-2.5 hover:bg-[#1e1e23] cursor-pointer text-sm"
                >
                  <span>
                    <span className="text-xs text-neutral-500 mr-2">{activeProject.identifier}-{iss.sequence_id}</span>
                    {iss.title}
                  </span>
                  <span className="text-xs text-neutral-400">{iss.priority}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto">
              {states.map((st) => (
                <div
                  key={st.id}
                  // preventDefault ҳатмӣ аст, бе он onDrop кор намекунад
                  onDragOver={(e) => e.preventDefault()}
                  // Вақте задачаро ба ин колонка мепартоӣ, id-ро гирифта статусашро иваз мекунад
                  onDrop={async (e) => {
                    e.preventDefault()
                    const issueId = e.dataTransfer.getData("text/plain")
                    const iss = issues.find((i) => i.id === issueId)
                    if (iss && iss.state_id !== st.id) {
                      await updateIssue({ workspaceSlug, projectId: currentProjectId, issueId, state_id: st.id })
                    }
                  }}
                  className="w-72 min-h-40 shrink-0 rounded-lg border border-[#242428] bg-[#161618] p-3 space-y-2"
                >
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: st.color }} />
                    <span>{st.name}</span>
                  </div>

                  {issues
                    .filter((iss) => iss.state_id === st.id)
                    .map((iss) => (
                      <div
                        key={iss.id}
                        draggable
                        // Ҳангоми гирифтани карточка id-и задачаро ба хотираи муваққатӣ мегузорад
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", iss.id)}
                        onClick={() => openEditIssue(iss)}
                        className="rounded border border-[#28282e] bg-[#1c1c21] p-3 hover:border-[#3b9ed6] cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex justify-between text-xs text-neutral-500">
                          <span>{activeProject.identifier}-{iss.sequence_id}</span>
                          <button
                            onClick={async (e) => {
                              e.stopPropagation()
                              await deleteIssue({ workspaceSlug, projectId: currentProjectId, issueId: iss.id })
                            }}
                            className="hover:text-red-400 cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                        <p className="mt-1 text-sm">{iss.title}</p>
                        <p className="mt-1 text-xs text-neutral-400">{iss.priority}</p>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modal: новый проект */}
      {showProjectForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={projectForm.handleSubmit(onCreateProject)} className="w-full max-w-sm rounded-xl border border-[#2a2a2e] bg-[#18181b] p-5 space-y-3">
            <h2 className="text-lg font-semibold">Новый проект</h2>
            <input {...projectForm.register("name", { required: true })} placeholder="Название" className="w-full rounded border border-[#303036] bg-[#111113] p-2 text-sm" />
            <input {...projectForm.register("identifier", { required: true })} placeholder="Код (APP)" className="w-full rounded border border-[#303036] bg-[#111113] p-2 text-sm uppercase" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowProjectForm(false)} className="rounded border border-[#303036] px-3 py-1.5 text-sm cursor-pointer">Отмена</button>
              <button className="rounded bg-[#3b9ed6] px-3 py-1.5 text-sm font-medium text-[#0c1419] cursor-pointer">Создать</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: новая задача */}
      {showIssueForm && activeProject && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) requestCloseIssueForm()
          }}
        >
          <form onSubmit={issueForm.handleSubmit(onCreateIssue)} className="w-full max-w-sm rounded-xl border border-[#2a2a2e] bg-[#18181b] p-5 space-y-3">
            <h2 className="text-lg font-semibold">Новая задача</h2>
            <input {...issueForm.register("title", { required: true })} placeholder="Название" className="w-full rounded border border-[#303036] bg-[#111113] p-2 text-sm" />
            <textarea {...issueForm.register("description")} rows={3} placeholder="Описание" className="w-full rounded border border-[#303036] bg-[#111113] p-2 text-sm" />
            <select {...issueForm.register("state_id", { required: true })} className="w-full rounded border border-[#303036] bg-[#111113] p-2 text-sm">
              {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select {...issueForm.register("priority")} defaultValue="medium" className="w-full rounded border border-[#303036] bg-[#111113] p-2 text-sm">
              <option value="none">none</option>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
              <option value="urgent">urgent</option>
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={requestCloseIssueForm} className="rounded border border-[#303036] px-3 py-1.5 text-sm cursor-pointer">Отмена</button>
              <button className="rounded bg-[#3b9ed6] px-3 py-1.5 text-sm font-medium text-[#0c1419] cursor-pointer">Создать</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: сохранить черновик при закрытии новой задачи */}
      {showDiscardDraftPrompt && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#2a2a30] bg-[#161618] p-5 space-y-4 shadow-2xl">
            <div>
              <h3 className="text-base font-semibold text-white">Save this draft?</h3>
              <p className="mt-1 text-xs text-neutral-400">
                Вы начали заполнять задачу. Сохранить её в Drafts или удалить?
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDiscardDraftPrompt(false)}
                className="rounded-lg border border-[#303036] px-3 py-1.5 text-xs text-neutral-200 hover:bg-[#242429] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  issueForm.reset()
                  setShowDiscardDraftPrompt(false)
                  setShowIssueForm(false)
                }}
                className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={savePendingIssueAsDraft}
                className="rounded-lg bg-[#389be0] px-3 py-1.5 text-xs font-medium text-[#081218] hover:bg-[#2f8ed1] cursor-pointer"
              >
                Save to Drafts
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Update issue (Plane style) */}
      <IssueUpdateModal
        workspaceSlug={workspaceSlug}
        projectId={currentProjectId}
        project={activeProject}
        issue={selectedIssue}
        onClose={() => setSelectedIssue(null)}
      />
    </div>
  )
}

export default WorkspaceShell
