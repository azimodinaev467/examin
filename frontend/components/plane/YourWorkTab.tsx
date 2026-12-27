"use client"

import { useEffect, useState } from "react"
import axios from "axios"
import type { DraftState } from "./draftUtils"
import type { EditableIssue } from "./IssueUpdateModal"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:3000/api/v1"

interface YourWorkTabProps {
  workspaceSlug: string
  projectId: string
}

type WorkFilter = "all" | "active" | "urgent" | "completed"

const YourWorkTab = ({ workspaceSlug, projectId }: YourWorkTabProps) => {
  const [filter, setFilter] = useState<WorkFilter>("all")
  const [states, setStates] = useState<DraftState[]>([])
  const [issues, setIssues] = useState<EditableIssue[]>([])

  useEffect(() => {
    if (!projectId) return

    const token =
      localStorage.getItem("token") || localStorage.getItem("access_token")
    const headers = token ? { Authorization: `Bearer ${token}` } : {}

    axios
      .get<DraftState[]>(`${API_URL}/workspaces/${workspaceSlug}/projects/${projectId}/states/`, { headers })
      .then((res) => setStates(res.data))

    axios
      .get<{ data?: EditableIssue[] }>(`${API_URL}/workspaces/${workspaceSlug}/projects/${projectId}/issues/`, { headers })
      .then((res) => setIssues(res.data.data || []))
  }, [workspaceSlug, projectId])

  const getState = (id: string) => {
    return states.find((s) => s.id === id)
  }

  const filtered = issues.filter((iss) => {
    const group = getState(iss.state_id)?.group
    if (filter === "active") return group === "started"
    if (filter === "completed") return group === "completed"
    if (filter === "urgent") return iss.priority === "urgent" || iss.priority === "high"
    return true
  })

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Your work</h2>
        <div className="flex gap-1 rounded-md border border-[#242428] bg-[#161618] p-1 text-xs">
          {[
            { id: "all" as const, label: "All" },
            { id: "active" as const, label: "In Progress" },
            { id: "urgent" as const, label: "High / Urgent" },
            { id: "completed" as const, label: "Completed" },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded px-2.5 py-1 cursor-pointer ${
                filter === f.id ? "bg-[#2a2a2e] text-white" : "text-neutral-400"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-neutral-500">Задач по этому фильтру нет</p>
      ) : (
        <div className="rounded-lg border border-[#242428] bg-[#161618] divide-y divide-[#242428]">
          {filtered.map((iss) => {
            const st = getState(iss.state_id)
            return (
              <div key={iss.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: st?.color || "#666" }}
                  />
                  <span>{iss.title}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-neutral-400">
                  <span>{st?.name || "—"}</span>
                  <span className="capitalize">{iss.priority}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default YourWorkTab
