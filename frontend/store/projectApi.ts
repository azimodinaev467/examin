import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:3000/api/v1"

export const projectApi = createApi({
  reducerPath: "projectApi",
  baseQuery: fetchBaseQuery({
    baseUrl: API_URL,
    // Ба ҳар запрос автоматикӣ token-ро ҳамчун Authorization: Bearer мечаспонад
    prepareHeaders: (headers) => {
      // Санҷиш барои Next.js: дар сервер localStorage нест, танҳо дар браузер ҳаст
      if (typeof window !== "undefined") {
        const token =
          localStorage.getItem("token") || localStorage.getItem("access_token")
        if (token) {
          headers.set("Authorization", `Bearer ${token}`)
        }
      }
      return headers
    },
  }),
  tagTypes: [
    "Projects",
    "ProjectMembers",
    "Issues",
    "States",
    "Labels",
    "Cycles",
    "Modules",
    "WorkspaceMembers",
  ],
  endpoints: (builder) => ({
    // ─── WORKSPACE MEMBERS ────────────────────────────────────
    getWsMembers: builder.query<any[], string>({
      query: (workspaceSlug) => `/workspaces/${workspaceSlug}/members`,
      providesTags: ["WorkspaceMembers"],
    }),
    inviteWsMember: builder.mutation<
      any,
      { workspaceSlug: string; email: string; role?: string }
    >({
      query: ({ workspaceSlug, email, role = "member" }) => ({
        url: `/workspaces/${workspaceSlug}/members/invite`,
        method: "POST",
        body: { email, role },
      }),
    }),
    updateWsMemberRole: builder.mutation<
      any,
      { workspaceSlug: string; userId: string; role: string }
    >({
      query: ({ workspaceSlug, userId, role }) => ({
        url: `/workspaces/${workspaceSlug}/members/${userId}`,
        method: "PATCH",
        body: { role },
      }),
      invalidatesTags: ["WorkspaceMembers"],
    }),
    removeWsMember: builder.mutation<
      void,
      { workspaceSlug: string; userId: string }
    >({
      query: ({ workspaceSlug, userId }) => ({
        url: `/workspaces/${workspaceSlug}/members/${userId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["WorkspaceMembers"],
    }),

    // ─── PROJECTS ─────────────────────────────────────────────
    getProjects: builder.query<any[], string>({
      query: (workspaceSlug) => `/workspaces/${workspaceSlug}/projects/`,
      providesTags: ["Projects"],
    }),
    createProject: builder.mutation<
      any,
      {
        workspaceSlug: string
        name: string
        identifier: string
        description?: string
      }
    >({
      query: ({ workspaceSlug, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/projects/`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Projects"],
    }),
    updateProject: builder.mutation<
      any,
      { workspaceSlug: string; projectId: string; name?: string; description?: string | null; is_archived?: boolean }
    >({
      query: ({ workspaceSlug, projectId, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Projects"],
    }),
    deleteProject: builder.mutation<
      void,
      { workspaceSlug: string; projectId: string }
    >({
      query: ({ workspaceSlug, projectId }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Projects"],
    }),
    getProjectMembers: builder.query<
      any[],
      { workspaceSlug: string; projectId: string }
    >({
      query: ({ workspaceSlug, projectId }) =>
        `/workspaces/${workspaceSlug}/projects/${projectId}/members`,
      providesTags: ["ProjectMembers"],
    }),
    addProjectMember: builder.mutation<
      any,
      { workspaceSlug: string; projectId: string; user_id: string; role?: string }
    >({
      query: ({ workspaceSlug, projectId, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/members`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["ProjectMembers"],
    }),
    removeProjectMember: builder.mutation<
      void,
      { workspaceSlug: string; projectId: string; userId: string }
    >({
      query: ({ workspaceSlug, projectId, userId }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/members/${userId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["ProjectMembers"],
    }),

    // ─── STATES ───────────────────────────────────────────────
    getStates: builder.query<any[], { workspaceSlug: string; projectId: string }>({
      query: ({ workspaceSlug, projectId }) =>
        `/workspaces/${workspaceSlug}/projects/${projectId}/states/`,
      providesTags: ["States"],
    }),
    createState: builder.mutation<
      any,
      {
        workspaceSlug: string
        projectId: string
        name: string
        color: string
        group: string
        order?: number
        is_default?: boolean
      }
    >({
      query: ({ workspaceSlug, projectId, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/states/`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["States"],
    }),
    updateState: builder.mutation<
      any,
      {
        workspaceSlug: string
        projectId: string
        stateId: string
        name?: string
        color?: string
        group?: string
        order?: number
      }
    >({
      query: ({ workspaceSlug, projectId, stateId, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/states/${stateId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["States"],
    }),
    deleteState: builder.mutation<
      void,
      { workspaceSlug: string; projectId: string; stateId: string; transfer_to_state_id?: string }
    >({
      query: ({ workspaceSlug, projectId, stateId, transfer_to_state_id }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/states/${stateId}`,
        method: "DELETE",
        ...(transfer_to_state_id ? { body: { transfer_to_state_id } } : {}),
      }),
      invalidatesTags: ["States", "Issues"],
    }),

    // ─── LABELS ───────────────────────────────────────────────
    getLabels: builder.query<any[], { workspaceSlug: string; projectId: string }>({
      query: ({ workspaceSlug, projectId }) =>
        `/workspaces/${workspaceSlug}/projects/${projectId}/labels/`,
      providesTags: ["Labels"],
    }),
    createLabel: builder.mutation<
      any,
      { workspaceSlug: string; projectId: string; name: string; color: string }
    >({
      query: ({ workspaceSlug, projectId, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/labels/`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Labels"],
    }),
    deleteLabel: builder.mutation<
      void,
      { workspaceSlug: string; projectId: string; labelId: string }
    >({
      query: ({ workspaceSlug, projectId, labelId }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/labels/${labelId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Labels"],
    }),

    // ─── ISSUES (TASKS) ───────────────────────────────────────
    getIssues: builder.query<
      { data?: any[]; next_cursor?: string | null },
      { workspaceSlug: string; projectId: string; search?: string; priority?: string; state?: string }
    >({
      query: ({ workspaceSlug, projectId, search, priority, state }) => {
        // URLSearchParams танҳо филтрҳои пуркардашударо ба URL мечаспонад (масалан ?search=bug)
        const params = new URLSearchParams()
        if (search) params.set("search", search)
        if (priority) params.set("priority", priority)
        if (state) params.set("state", state)
        const qs = params.toString()
        return `/workspaces/${workspaceSlug}/projects/${projectId}/issues/${qs ? `?${qs}` : ""}`
      },
      // providesTags / invalidatesTags: баъди иваз кардани задача, рӯйхат автоматикӣ нав мешавад
      providesTags: ["Issues"],
    }),
    createIssue: builder.mutation<
      any,
      {
        workspaceSlug: string
        projectId: string
        title: string
        description?: string
        state_id: string
        priority?: string
        parent_id?: string | null
        start_date?: string | null
        due_date?: string | null
        estimate_points?: number | null
        assignee_ids?: string[]
        label_ids?: string[]
      }
    >({
      query: ({ workspaceSlug, projectId, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/issues/`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Issues"],
    }),
    updateIssue: builder.mutation<
      any,
      {
        workspaceSlug: string
        projectId: string
        issueId: string
        title?: string
        description?: string | null
        state_id?: string
        priority?: string
        parent_id?: string | null
        start_date?: string | null
        due_date?: string | null
        estimate_points?: number | null
      }
    >({
      query: ({ workspaceSlug, projectId, issueId, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/issues/${issueId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Issues"],
    }),
    deleteIssue: builder.mutation<
      void,
      { workspaceSlug: string; projectId: string; issueId: string }
    >({
      query: ({ workspaceSlug, projectId, issueId }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/issues/${issueId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Issues"],
    }),
    addIssueAssignee: builder.mutation<
      any,
      { workspaceSlug: string; projectId: string; issueId: string; user_id: string }
    >({
      query: ({ workspaceSlug, projectId, issueId, user_id }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/issues/${issueId}/assignees`,
        method: "POST",
        body: { user_id },
      }),
      invalidatesTags: ["Issues"],
    }),
    removeIssueAssignee: builder.mutation<
      any,
      { workspaceSlug: string; projectId: string; issueId: string; userId: string }
    >({
      query: ({ workspaceSlug, projectId, issueId, userId }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/issues/${issueId}/assignees/${userId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Issues"],
    }),
    addIssueLabel: builder.mutation<
      any,
      { workspaceSlug: string; projectId: string; issueId: string; label_id: string }
    >({
      query: ({ workspaceSlug, projectId, issueId, label_id }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/issues/${issueId}/labels`,
        method: "POST",
        body: { label_id },
      }),
      invalidatesTags: ["Issues"],
    }),
    removeIssueLabel: builder.mutation<
      any,
      { workspaceSlug: string; projectId: string; issueId: string; labelId: string }
    >({
      query: ({ workspaceSlug, projectId, issueId, labelId }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/issues/${issueId}/labels/${labelId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Issues"],
    }),

    // ─── CYCLES ───────────────────────────────────────────────
    getCycles: builder.query<any[], { workspaceSlug: string; projectId: string }>({
      query: ({ workspaceSlug, projectId }) =>
        `/workspaces/${workspaceSlug}/projects/${projectId}/cycles/`,
      providesTags: ["Cycles"],
    }),
    createCycle: builder.mutation<
      any,
      {
        workspaceSlug: string
        projectId: string
        name: string
        description?: string
        start_date?: string | null
        end_date?: string | null
      }
    >({
      query: ({ workspaceSlug, projectId, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/cycles/`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Cycles"],
    }),
    deleteCycle: builder.mutation<
      void,
      { workspaceSlug: string; projectId: string; cycleId: string }
    >({
      query: ({ workspaceSlug, projectId, cycleId }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/cycles/${cycleId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Cycles"],
    }),
    addIssuesToCycle: builder.mutation<
      any,
      { workspaceSlug: string; projectId: string; cycleId: string; issue_ids: string[] }
    >({
      query: ({ workspaceSlug, projectId, cycleId, issue_ids }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/cycles/${cycleId}/issues`,
        method: "POST",
        body: { issue_ids },
      }),
      invalidatesTags: ["Cycles", "Issues"],
    }),
    removeIssueFromCycle: builder.mutation<
      void,
      { workspaceSlug: string; projectId: string; cycleId: string; issueId: string }
    >({
      query: ({ workspaceSlug, projectId, cycleId, issueId }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/cycles/${cycleId}/issues/${issueId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Cycles", "Issues"],
    }),

    // ─── MODULES ──────────────────────────────────────────────
    getModules: builder.query<any[], { workspaceSlug: string; projectId: string }>({
      query: ({ workspaceSlug, projectId }) =>
        `/workspaces/${workspaceSlug}/projects/${projectId}/modules/`,
      providesTags: ["Modules"],
    }),
    createModule: builder.mutation<
      any,
      {
        workspaceSlug: string
        projectId: string
        name: string
        description?: string
        status?: string
        start_date?: string | null
        target_date?: string | null
      }
    >({
      query: ({ workspaceSlug, projectId, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/modules/`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Modules"],
    }),
    deleteModule: builder.mutation<
      void,
      { workspaceSlug: string; projectId: string; moduleId: string }
    >({
      query: ({ workspaceSlug, projectId, moduleId }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/modules/${moduleId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Modules"],
    }),
    addIssuesToModule: builder.mutation<
      any,
      { workspaceSlug: string; projectId: string; moduleId: string; issue_ids: string[] }
    >({
      query: ({ workspaceSlug, projectId, moduleId, issue_ids }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/modules/${moduleId}/issues`,
        method: "POST",
        body: { issue_ids },
      }),
      invalidatesTags: ["Modules", "Issues"],
    }),
    removeIssueFromModule: builder.mutation<
      void,
      { workspaceSlug: string; projectId: string; moduleId: string; issueId: string }
    >({
      query: ({ workspaceSlug, projectId, moduleId, issueId }) => ({
        url: `/workspaces/${workspaceSlug}/projects/${projectId}/modules/${moduleId}/issues/${issueId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Modules", "Issues"],
    }),
  }),
})

export const {
  useGetWsMembersQuery,
  useInviteWsMemberMutation,
  useUpdateWsMemberRoleMutation,
  useRemoveWsMemberMutation,
  useGetProjectsQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useGetProjectMembersQuery,
  useAddProjectMemberMutation,
  useRemoveProjectMemberMutation,
  useGetStatesQuery,
  useCreateStateMutation,
  useUpdateStateMutation,
  useDeleteStateMutation,
  useGetLabelsQuery,
  useCreateLabelMutation,
  useDeleteLabelMutation,
  useGetIssuesQuery,
  useCreateIssueMutation,
  useUpdateIssueMutation,
  useDeleteIssueMutation,
  useAddIssueAssigneeMutation,
  useRemoveIssueAssigneeMutation,
  useAddIssueLabelMutation,
  useRemoveIssueLabelMutation,
  useGetCyclesQuery,
  useCreateCycleMutation,
  useDeleteCycleMutation,
  useAddIssuesToCycleMutation,
  useRemoveIssueFromCycleMutation,
  useGetModulesQuery,
  useCreateModuleMutation,
  useDeleteModuleMutation,
  useAddIssuesToModuleMutation,
  useRemoveIssueFromModuleMutation,
} = projectApi
