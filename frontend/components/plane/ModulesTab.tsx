"use client"

import { useForm } from "react-hook-form"
import {
  useGetModulesQuery,
  useCreateModuleMutation,
  useDeleteModuleMutation,
} from "@/store/projectApi"

interface ModulesTabProps {
  workspaceSlug: string
  projectId: string
}

interface ModuleForm {
  name: string
  status: string
  description: string
  start_date: string
  target_date: string
}

const ModulesTab = ({ workspaceSlug, projectId }: ModulesTabProps) => {
  const { data: modules = [] } = useGetModulesQuery({ workspaceSlug, projectId })
  const [createModule] = useCreateModuleMutation()
  const [deleteModule] = useDeleteModuleMutation()
  const { register, handleSubmit, reset } = useForm<ModuleForm>({
    defaultValues: { status: "backlog" },
  })

  const onSubmit = async (data: ModuleForm) => {
    const res = await createModule({
      workspaceSlug,
      projectId,
      name: data.name,
      status: data.status,
      description: data.description || undefined,
      start_date: data.start_date ? new Date(data.start_date).toISOString() : undefined,
      target_date: data.target_date ? new Date(data.target_date).toISOString() : undefined,
    })
    if (!res.error) reset()
  }

  return (
    <div className="max-w-lg space-y-4">
      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-2">
        <input
          {...register("name", { required: true })}
          placeholder="Название модуля"
          className="rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm"
        />
        <select
          {...register("status")}
          className="rounded border border-[#303036] bg-[#161618] px-2 text-sm"
        >
          <option value="backlog">backlog</option>
          <option value="in_progress">in_progress</option>
          <option value="paused">paused</option>
          <option value="completed">completed</option>
          <option value="cancelled">cancelled</option>
        </select>
        <input {...register("start_date")} type="date" className="rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm" />
        <input {...register("target_date")} type="date" className="rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm" />
        <input
          {...register("description")}
          placeholder="Описание"
          className="col-span-2 rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm"
        />
        <button className="col-span-2 rounded bg-[#3b9ed6] py-2 text-sm text-[#0c1419] font-medium cursor-pointer">
          + Создать модуль
        </button>
      </form>

      {modules.map((m) => (
        <div key={m.id} className="flex justify-between rounded border border-[#242428] bg-[#161618] p-3 text-sm">
          <div>
            <p className="font-medium">{m.name} <span className="text-xs text-neutral-500">({m.status})</span></p>
            <p className="text-xs text-neutral-400">{m.start_date?.slice(0, 10) || "—"} → {m.target_date?.slice(0, 10) || "—"}</p>
          </div>
          <button
            onClick={() => deleteModule({ workspaceSlug, projectId, moduleId: m.id })}
            className="text-xs text-red-400 cursor-pointer"
          >
            Удалить
          </button>
        </div>
      ))}
    </div>
  )
}

export default ModulesTab