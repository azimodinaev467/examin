"use client"

import { useForm } from "react-hook-form"
import {
  useGetCyclesQuery,
  useCreateCycleMutation,
  useDeleteCycleMutation,
} from "@/store/projectApi"

interface CyclesTabProps {
  workspaceSlug: string
  projectId: string
}

interface CycleForm {
  name: string
  description: string
  start_date: string
  end_date: string
}

const CyclesTab = ({ workspaceSlug, projectId }: CyclesTabProps) => {
  const { data: cycles = [] } = useGetCyclesQuery({ workspaceSlug, projectId })
  const [createCycle] = useCreateCycleMutation()
  const [deleteCycle] = useDeleteCycleMutation()
  const { register, handleSubmit, reset } = useForm<CycleForm>()

  const onSubmit = async (data: CycleForm) => {
    await createCycle({
      workspaceSlug,
      projectId,
      name: data.name,
      description: data.description || undefined,
      start_date: data.start_date ? new Date(data.start_date).toISOString() : undefined,
      end_date: data.end_date ? new Date(data.end_date).toISOString() : undefined,
    })
    reset()
  }

  return (
    <div className="max-w-lg space-y-4">
      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-2">
        <input
          {...register("name", { required: true })}
          placeholder="Название цикла"
          className="rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm"
        />
        <input
          {...register("description")}
          placeholder="Описание"
          className="rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm"
        />
        <input {...register("start_date")} type="date" className="rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm" />
        <input {...register("end_date")} type="date" className="rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm" />
        <button className="col-span-2 rounded bg-[#3b9ed6] py-2 text-sm text-[#0c1419] font-medium cursor-pointer">
          + Создать цикл
        </button>
      </form>

      {cycles.map((c) => (
        <div key={c.id} className="flex justify-between rounded border border-[#242428] bg-[#161618] p-3 text-sm">
          <div>
            <p className="font-medium">{c.name} <span className="text-xs text-neutral-500">({c.status})</span></p>
            <p className="text-xs text-neutral-400">{c.start_date?.slice(0, 10) || "—"} → {c.end_date?.slice(0, 10) || "—"}</p>
          </div>
          <button
            onClick={() => deleteCycle({ workspaceSlug, projectId, cycleId: c.id })}
            className="text-xs text-red-400 cursor-pointer"
          >
            Удалить
          </button>
        </div>
      ))}
    </div>
  )
}

export default CyclesTab
