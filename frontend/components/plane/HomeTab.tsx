"use client"

import {
  BarChart3,
  ChevronDown,
  Columns3,
  LayoutGrid,
  ListFilter,
  MoreHorizontal,
  Plus,
  SlidersHorizontal,
  Users,
} from "lucide-react"
import { useGetIssuesQuery, useGetStatesQuery } from "@/store/projectApi"
import { PriorityIcon, StateGroupIcon } from "./DraftsModal"
import type { DraftPriority, DraftProject, DraftState } from "./draftUtils"
import type { EditableIssue } from "./IssueUpdateModal"

interface HomeTabProps {
  workspaceSlug: string
  projectId: string
  projects: DraftProject[]
  onOpenIssues: () => void
  onNewIssue: () => void
  onEditIssue?: (issue: EditableIssue) => void
  onMoveIssue?: (issueId: string, stateId: string) => void | Promise<void>
}

const HomeTab = ({
  workspaceSlug,
  projectId,
  projects,
  onOpenIssues,
  onNewIssue,
  onEditIssue,
  onMoveIssue,
}: HomeTabProps) => {
  const { data: statesData = [] } = useGetStatesQuery(
    { workspaceSlug, projectId },
    { skip: !projectId }
  )
  const { data: issuesData } = useGetIssuesQuery(
    { workspaceSlug, projectId },
    { skip: !projectId }
  )
  const states = statesData as DraftState[]
  const issues = (issuesData?.data || []) as EditableIssue[]
  const activeProject = projects.find((p) => p.id === projectId)
  const stateMap = new Map(states.map((s) => [s.id, s]))

  return (
    <div className="-m-5 h-full min-h-0 overflow-hidden bg-[#111113]">
      <div className="flex h-16 items-center justify-between border-b border-[#242428] px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm">
            <span className="truncate text-neutral-400">{workspaceSlug}</span>
            <span className="text-neutral-600">/</span>
            <span className="truncate font-medium text-neutral-100">Work items</span>
            <span className="rounded bg-[#242428] px-1.5 py-0.5 text-[11px] text-neutral-400">{issues.length}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="flex h-9 items-center gap-2 rounded-md px-2.5 text-sm text-neutral-400 hover:bg-[#1d1d20] hover:text-neutral-200 cursor-pointer">
            <LayoutGrid size={15} />
            <ChevronDown size={13} />
          </button>
          <button className="flex h-9 items-center gap-2 rounded-md border border-[#303036] px-3 text-sm text-neutral-300 hover:bg-[#1d1d20] cursor-pointer">
            <ListFilter size={15} />
            Display
          </button>
          <button
            onClick={onOpenIssues}
            className="flex h-9 items-center gap-2 rounded-md px-3 text-sm text-neutral-300 hover:bg-[#1d1d20] cursor-pointer"
          >
            <BarChart3 size={15} />
            Analytics
          </button>
          <button
            onClick={onNewIssue}
            className="flex h-9 items-center gap-2 rounded-md bg-[#3b9ed6] px-3 text-sm font-semibold text-[#08131a] hover:bg-[#55afe1] cursor-pointer"
          >
            <Plus size={15} />
            Add work item
          </button>
          <button className="grid h-9 w-9 place-items-center rounded-md text-neutral-400 hover:bg-[#1d1d20] cursor-pointer">
            <MoreHorizontal size={18} />
          </button>
        </div>
      </div>

      <div className="flex h-12 items-center justify-between border-b border-[#242428] px-5">
        <div className="flex items-center gap-1">
          <button className="rounded-md bg-[#242428] px-3 py-1.5 text-xs font-medium text-neutral-100 cursor-pointer">
            Basic
          </button>
          <button className="rounded-md px-3 py-1.5 text-xs text-neutral-400 hover:text-neutral-200 cursor-pointer">
            PQL
          </button>
          <button className="ml-1 grid h-8 w-8 place-items-center rounded-md text-neutral-400 hover:bg-[#1d1d20] hover:text-neutral-100 cursor-pointer">
            <SlidersHorizontal size={15} />
          </button>
        </div>
        <button className="rounded-md border border-[#303036] px-3 py-1.5 text-xs text-neutral-300 hover:bg-[#1d1d20] cursor-pointer">
          Save as
        </button>
      </div>

      <div className="h-[calc(100%-112px)] overflow-x-auto px-5 py-4">
        {states.length === 0 ? (
          <div className="grid h-full place-items-center">
            <div className="text-center">
              <Columns3 size={28} className="mx-auto mb-3 text-neutral-600" />
              <p className="text-sm text-neutral-400">Создайте состояния проекта для отображения доски</p>
            </div>
          </div>
        ) : (
          <div className="flex h-full gap-3">
            {states.map((st) => {
              const columnIssues = issues.filter((iss) => iss.state_id === st.id)
              return (
                <div
                  key={st.id}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault()
                    const issueId = event.dataTransfer.getData("text/plain")
                    if (issueId) void onMoveIssue?.(issueId, st.id)
                  }}
                  className="flex h-full w-[280px] min-w-[280px] flex-col"
                >
                  <div className="mb-2 flex h-9 items-center justify-between px-1">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <StateGroupIcon group={st.group} color={st.color} size={16} />
                      <span>{st.name}</span>
                      <span className="text-xs font-normal text-neutral-500">{columnIssues.length}</span>
                    </div>
                    <div className="flex items-center gap-1 text-neutral-500">
                      <button
                        onClick={onNewIssue}
                        className="grid h-7 w-7 place-items-center rounded hover:bg-[#25252a] hover:text-neutral-200 cursor-pointer"
                      >
                        <Plus size={14} />
                      </button>
                      <button className="grid h-7 w-7 place-items-center rounded hover:bg-[#25252a] hover:text-neutral-200 cursor-pointer">
                        <MoreHorizontal size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                    {columnIssues.map((iss) => {
                      const priority = (
                        iss.priority === "low" ||
                        iss.priority === "medium" ||
                        iss.priority === "high" ||
                        iss.priority === "urgent"
                          ? iss.priority
                          : "none"
                      ) as DraftPriority
                      return (
                        <button
                          key={iss.id}
                          type="button"
                          draggable
                          onDragStart={(event) => event.dataTransfer.setData("text/plain", iss.id)}
                          onClick={() => onEditIssue?.(iss)}
                          className="group w-full rounded-lg border border-[#29292f] bg-[#1a1a1d] px-3 py-3 text-left shadow-[0_1px_0_rgba(0,0,0,0.25)] transition-colors hover:border-[#3a3a42] hover:bg-[#1d1d21] cursor-pointer active:cursor-grabbing"
                        >
                          <div className="mb-2 text-[11px] font-medium text-neutral-500">
                            {activeProject?.identifier}-{iss.sequence_id}
                          </div>
                          <div className="line-clamp-2 text-[13px] font-semibold leading-5 text-neutral-100">
                            {iss.title}
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            <span className="flex h-6 items-center gap-1.5 rounded-md border border-[#303036] px-2 text-[11px] text-neutral-400">
                              <StateGroupIcon group={st.group} color={st.color} size={12} />
                              {st.name}
                            </span>
                            <span className="grid h-6 w-6 place-items-center rounded-md text-neutral-500">
                              <PriorityIcon priority={priority} size={13} />
                            </span>
                            {Array.isArray(iss.assignees) && iss.assignees.length > 0 && (
                              <span className="ml-auto grid h-6 w-6 place-items-center rounded-full bg-[#2a2a30] text-neutral-400">
                                <Users size={12} />
                              </span>
                            )}
                          </div>
                        </button>
                      )
                    })}

                    <button
                      onClick={onNewIssue}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-neutral-500 hover:bg-[#1a1a1d] hover:text-neutral-300 cursor-pointer"
                    >
                      <Plus size={14} />
                      New work item
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default HomeTab