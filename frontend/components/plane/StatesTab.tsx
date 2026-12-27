"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import {
  useGetStatesQuery,
  useCreateStateMutation,
  useDeleteStateMutation,
} from "@/store/projectApi"

interface StatesTabProps {
  workspaceSlug: string
  projectId: string
}

interface StateForm {
  name: string
  group: string
  color: string
}

function getStateErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = error.data
    if (data && typeof data === "object") {
      if ("error" in data && data.error && typeof data.error === "object" && "message" in data.error && typeof data.error.message === "string") {
        return data.error.message
      }
      if ("message" in data && typeof data.message === "string") return data.message
    }
  }
  return "Не удалось удалить статус"
}

const StatesTab = ({ workspaceSlug, projectId }: StatesTabProps) => {
  const { data: states = [] } = useGetStatesQuery({ workspaceSlug, projectId })
  const [createState] = useCreateStateMutation()
  const [deleteState] = useDeleteStateMutation()
  const [errorMsg, setErrorMsg] = useState("")
  const { register, handleSubmit, reset } = useForm<StateForm>({
    defaultValues: { group: "backlog", color: "#3b82f6" },
  })

  const onSubmit = async (data: StateForm) => {
    setErrorMsg("")
    const res = await createState({
      workspaceSlug,
      projectId,
      name: data.name,
      group: data.group,
      color: data.color,
      order: states.length,
    })
    if (!res.error) reset()
  }

  const handleDelete = async (stateId: string) => {
    setErrorMsg("")
    const otherState = states.find((st) => st.id !== stateId)
    const res = await deleteState({
      workspaceSlug,
      projectId,
      stateId,
      transfer_to_state_id: otherState?.id,
    })
    if (res.error) setErrorMsg(getStateErrorMessage(res.error))
  }

  return (
    <div className="max-w-lg space-y-4">
      <form onSubmit={handleSubmit(onSubmit)} className="flex gap-2">
        <input
          {...register("name", { required: true })}
          placeholder="Название"
          className="flex-1 rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm"
        />
        <select
          {...register("group")}
          className="rounded border border-[#303036] bg-[#161618] px-2 text-sm"
        >
          <option value="backlog">backlog</option>
          <option value="unstarted">unstarted</option>
          <option value="started">started</option>
          <option value="completed">completed</option>
          <option value="cancelled">cancelled</option>
        </select>
        <input
          {...register("color")}
          type="color"
          className="w-10 rounded bg-[#161618]"
        />
        <button className="rounded bg-[#3b9ed6] px-3 py-2 text-sm text-[#0c1419]">+</button>
      </form>

      {errorMsg && <p className="text-sm text-red-400">{errorMsg}</p>}

      {states.map((s) => (
        <div key={s.id} className="flex justify-between rounded border border-[#242428] bg-[#161618] p-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: s.color }} />
            <span>{s.name}</span>
            <span className="text-xs text-neutral-500">{s.group}</span>
          </div>
          <button
            onClick={() => handleDelete(s.id)}
            className="text-xs text-red-400 cursor-pointer"
          >
            Удалить
          </button>
        </div>
      ))}
    </div>
  )
}

export default StatesTab