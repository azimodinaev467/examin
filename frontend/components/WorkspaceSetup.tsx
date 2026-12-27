"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import {
  useGetWorkspacesQuery,
  useCreateWorkspaceMutation,
  useLazyGetInviteByTokenQuery,
  useAcceptInviteMutation,
} from "@/store/workspaceApi"

interface WorkspaceForm {
  name: string
  slug: string
}

interface InviteForm {
  token: string
}

function getWorkspaceErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = error.data
    if (data && typeof data === "object" && "error" in data && data.error && typeof data.error === "object" && "message" in data.error && typeof data.error.message === "string") {
      return data.error.message
    }
  }
  return "Ошибка создания workspace"
}

const WorkspaceSetup = () => {
  const router = useRouter()
  const { data: workspaces = [], isLoading, isError, error, refetch } = useGetWorkspacesQuery(undefined)
  const [createWorkspace] = useCreateWorkspaceMutation()
  const [fetchInvite, { data: inviteData }] = useLazyGetInviteByTokenQuery()
  const [acceptInvite] = useAcceptInviteMutation()

  const [mode, setMode] = useState<"empty" | "create" | "invites">("empty")
  const [errorMsg, setErrorMsg] = useState("")

  const { register, handleSubmit, setValue, reset } = useForm<WorkspaceForm>()
  const inviteForm = useForm<InviteForm>()

  useEffect(() => {
    if (isError && error && "status" in error && error.status === 401) {
      localStorage.removeItem("token")
      localStorage.removeItem("access_token")
      router.replace("/login")
    }
  }, [isError, error, router])

  const onCreate = async (data: WorkspaceForm) => {
    setErrorMsg("")
    try {
      const ws = await createWorkspace(data).unwrap()
      reset()
      router.replace(`/${ws.slug}`)
    } catch (err: unknown) {
      setErrorMsg(getWorkspaceErrorMessage(err))
    }
  }

  const onCheckInvite = async (data: InviteForm) => {
    setErrorMsg("")
    try {
      await fetchInvite(data.token).unwrap()
    } catch (err) {
      setErrorMsg("Приглашение не найдено")
    }
  }

  const handleAcceptInvite = async () => {
    setErrorMsg("")
    const token = inviteForm.getValues("token")
    try {
      await acceptInvite(token).unwrap()
      await refetch()
      inviteForm.reset()
      setMode("empty")
    } catch (err) {
      setErrorMsg("Не удалось принять приглашение")
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center text-sm text-neutral-400">
        Загрузка...
      </div>
    )
  }

  if (mode === "create") {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-6">
          <h2 className="mb-4 text-xl font-semibold text-white">Create new workspace</h2>
          <form onSubmit={handleSubmit(onCreate)} className="flex flex-col gap-3">
            <input
              className="rounded-lg border border-[#303036] bg-[#141414] p-2.5 text-sm text-white outline-none focus:border-[#3b9ed6]"
              placeholder="Название"
              {...register("name", {
                required: true,
                onChange: (e) => {
                  setValue("slug", e.target.value.toLowerCase().replaceAll(" ", "-"))
                },
              })}
            />
            <input
              className="rounded-lg border border-[#303036] bg-[#141414] p-2.5 text-sm text-white outline-none focus:border-[#3b9ed6]"
              placeholder="slug (например: my-team)"
              {...register("slug", { required: true })}
            />
            {errorMsg && <p className="text-sm text-red-400">{errorMsg}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="rounded-md border border-[#333] bg-[#222] px-4 py-2 text-sm text-neutral-200 cursor-pointer"
                onClick={() => setMode("empty")}
              >
                Назад
              </button>
              <button className="rounded-md bg-[#3b9ed6] px-4 py-2 text-sm font-medium text-[#0c1419] cursor-pointer">
                Создать
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  if (mode === "invites") {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-6">
          <h2 className="mb-4 text-xl font-semibold text-white">Check pending invites</h2>
          <form onSubmit={inviteForm.handleSubmit(onCheckInvite)} className="flex flex-col gap-3">
            <input
              className="rounded-lg border border-[#303036] bg-[#141414] p-2.5 text-sm text-white outline-none focus:border-[#3b9ed6]"
              placeholder="invite token"
              {...inviteForm.register("token", { required: true })}
            />
            {errorMsg && <p className="text-sm text-red-400">{errorMsg}</p>}
            {inviteData && (
              <div className="rounded-lg border border-[#303036] bg-[#141414] p-3 text-sm text-neutral-200">
                <p>Email: {inviteData.email}</p>
                <p>Роль: {inviteData.role}</p>
                <button
                  type="button"
                  className="mt-2 rounded-md bg-[#3b9ed6] px-3 py-1.5 text-sm font-medium text-[#0c1419] cursor-pointer"
                  onClick={handleAcceptInvite}
                >
                  Принять
                </button>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="rounded-md border border-[#333] bg-[#222] px-4 py-2 text-sm text-neutral-200 cursor-pointer"
                onClick={() => setMode("empty")}
              >
                Назад
              </button>
              <button className="rounded-md bg-[#2c2c2c] px-4 py-2 text-sm text-white cursor-pointer">
                Проверить
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  if (workspaces.length > 0) {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-6 text-center">
          <h1 className="mb-4 text-xl font-semibold text-white">Выберите workspace</h1>
          <div className="mb-6 flex flex-col gap-2">
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                className="rounded-lg border border-[#303036] bg-[#141414] p-3 text-left text-white hover:border-[#3b9ed6] cursor-pointer"
                onClick={() => router.push(`/${ws.slug}`)}
              >
                {ws.name}
              </button>
            ))}
          </div>
          <div className="flex justify-center gap-3">
            <button
              className="rounded-md border border-[#333] bg-[#222] px-4 py-2 text-sm text-neutral-200 cursor-pointer"
              onClick={() => setMode("invites")}
            >
              Check pending invites
            </button>
            <button
              className="rounded-md bg-[#3b9ed6] px-4 py-2 text-sm font-medium text-[#0c1419] cursor-pointer"
              onClick={() => setMode("create")}
            >
              Create new workspace
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center p-4">
      <div className="w-full max-w-lg text-center">
        <h1 className="text-2xl font-semibold text-white">Not Authorized!</h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-400">
          You&apos;re not a member of this workspace. Please contact the
          workspace admin to get an invitation or check your pending
          invitations.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            className="rounded-md border border-[#333] bg-[#222] hover:bg-[#2a2a2a] px-4 py-2 text-sm font-medium text-neutral-200 cursor-pointer"
            onClick={() => setMode("invites")}
          >
            Check pending invites
          </button>
          <button
            className="rounded-md bg-[#3b9ed6] hover:bg-[#338ec2] px-4 py-2 text-sm font-medium text-[#0c1419] cursor-pointer"
            onClick={() => setMode("create")}
          >
            Create new workspace
          </button>
        </div>
      </div>
    </div>
  )
}

export default WorkspaceSetup
