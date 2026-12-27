"use client"

import { useForm } from "react-hook-form"
import {
  useGetLabelsQuery,
  useCreateLabelMutation,
  useDeleteLabelMutation,
} from "@/store/projectApi"

interface LabelsTabProps {
  workspaceSlug: string
  projectId: string
}

interface LabelForm {
  name: string
  color: string
}

const LabelsTab = ({ workspaceSlug, projectId }: LabelsTabProps) => {
  const { data: labels = [] } = useGetLabelsQuery({ workspaceSlug, projectId })
  const [createLabel] = useCreateLabelMutation()
  const [deleteLabel] = useDeleteLabelMutation()
  const { register, handleSubmit, reset } = useForm<LabelForm>()

  const onSubmit = async (data: LabelForm) => {
    await createLabel({ workspaceSlug, projectId, ...data })
    reset()
  }

  return (
    <div className="max-w-lg space-y-4">
      <form onSubmit={handleSubmit(onSubmit)} className="flex gap-2">
        <input
          {...register("name", { required: true })}
          placeholder="Название метки"
          className="flex-1 rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm"
        />
        <input
          {...register("color")}
          type="color"
          defaultValue="#22c55e"
          className="w-10 rounded bg-[#161618]"
        />
        <button className="rounded bg-[#3b9ed6] px-3 py-2 text-sm text-[#0c1419]">+</button>
      </form>

      <div className="flex flex-wrap gap-2">
        {labels.map((l) => (
          <div key={l.id} className="flex items-center gap-2 rounded-full border border-[#242428] bg-[#161618] px-3 py-1 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.color }} />
            <span>{l.name}</span>
            <button
              onClick={() => deleteLabel({ workspaceSlug, projectId, labelId: l.id })}
              className="text-neutral-500 hover:text-red-400 cursor-pointer"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default LabelsTab
