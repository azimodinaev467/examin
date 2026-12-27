import WorkspaceShell from "@/components/WorkspaceShell"

export default async function WorkspaceSlugPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>
}) {
  const { workspaceSlug } = await params
  return <WorkspaceShell workspaceSlug={workspaceSlug} />
}
