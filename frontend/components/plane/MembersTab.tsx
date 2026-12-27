"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import {
  useGetWsMembersQuery,
  useInviteWsMemberMutation,
  useUpdateWsMemberRoleMutation,
  useRemoveWsMemberMutation,
} from "@/store/projectApi"

interface MembersTabProps {
  workspaceSlug: string
}

interface MemberInviteForm {
  email: string
  role: string
}

const MembersTab = ({ workspaceSlug }: MembersTabProps) => {
  const { data: members = [] } = useGetWsMembersQuery(workspaceSlug)
  const [inviteMember] = useInviteWsMemberMutation()
  const [updateRole] = useUpdateWsMemberRoleMutation()
  const [removeMember] = useRemoveWsMemberMutation()
  const { register, handleSubmit, reset } = useForm<MemberInviteForm>({
    defaultValues: { role: "member" },
  })
  const [info, setInfo] = useState("")

  const onSubmit = async (data: MemberInviteForm) => {
    try {
      const res = await inviteMember({ workspaceSlug, ...data }).unwrap()
      setInfo("Token: " + res.token)
      reset()
    } catch (err) {
      setInfo("Не удалось пригласить участника")
    }
  }

  return (
    <div className="max-w-lg space-y-4">
      <form onSubmit={handleSubmit(onSubmit)} className="flex gap-2">
        <input
          {...register("email", { required: true })}
          type="email"
          placeholder="email@example.com"
          className="flex-1 rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm"
        />
        <select
          {...register("role")}
          className="rounded border border-[#303036] bg-[#161618] px-2 text-sm"
        >
          <option value="admin">admin</option>
          <option value="member">member</option>
          <option value="guest">guest</option>
        </select>
        <button className="rounded bg-[#3b9ed6] px-4 py-2 text-sm text-[#0c1419] font-medium cursor-pointer">
          Invite
        </button>
      </form>

      {info && <p className="text-xs text-emerald-400 break-all">{info}</p>}

      {members.map((m) => (
        <div key={m.user_id} className="flex items-center justify-between rounded border border-[#242428] bg-[#161618] p-3 text-sm">
          <div>
            <p>{m.user?.display_name || m.user_id}</p>
            <p className="text-xs text-neutral-500">{m.user?.email}</p>
          </div>
          {m.role === "owner" ? (
            <span className="text-xs text-[#3b9ed6]">owner</span>
          ) : (
            <div className="flex items-center gap-2">
              <select
                value={m.role}
                onChange={(e) => updateRole({ workspaceSlug, userId: m.user_id, role: e.target.value })}
                className="rounded border border-[#303036] bg-[#111113] px-2 py-1 text-xs"
              >
                <option value="admin">admin</option>
                <option value="member">member</option>
                <option value="guest">guest</option>
              </select>
              <button
                onClick={() => removeMember({ workspaceSlug, userId: m.user_id })}
                className="text-xs text-red-400 cursor-pointer"
              >
                Удалить
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default MembersTab