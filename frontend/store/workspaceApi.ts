import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react"

interface WorkspaceSummary {
  id: string
  name: string
  slug: string
}

export const workspaceApi = createApi({
  reducerPath: "workspaceApi",
  baseQuery: fetchBaseQuery({
    baseUrl:
      process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:3000/api/v1",
    prepareHeaders: (headers) => {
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
  tagTypes: ["Workspaces", "Members"],
  endpoints: (builder) => ({
    getWorkspaces: builder.query<WorkspaceSummary[], void>({
      query: () => "/workspaces/",
      providesTags: ["Workspaces"],
    }),

    createWorkspace: builder.mutation<WorkspaceSummary, { name: string; slug: string }>({
      query: (body) => ({ url: "/workspaces/", method: "POST", body }),
      invalidatesTags: ["Workspaces"],
    }),

    getWorkspace: builder.query({
      query: (workspaceSlug) => `/workspaces/${workspaceSlug}`,
    }),

    updateWorkspace: builder.mutation({
      query: ({ workspaceSlug, ...body }) => ({
        url: `/workspaces/${workspaceSlug}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Workspaces"],
    }),

    deleteWorkspace: builder.mutation({
      query: (workspaceSlug) => ({ url: `/workspaces/${workspaceSlug}`, method: "DELETE" }),
      invalidatesTags: ["Workspaces"],
    }),

    getMembers: builder.query({
      query: (workspaceSlug) => `/workspaces/${workspaceSlug}/members`,
      providesTags: ["Members"],
    }),

    addMember: builder.mutation({
      query: ({ workspaceSlug, ...body }) => ({
        url: `/workspaces/${workspaceSlug}/members`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Members"],
    }),

    updateMemberRole: builder.mutation({
      query: ({ workspaceSlug, userId, role }) => ({
        url: `/workspaces/${workspaceSlug}/members/${userId}`,
        method: "PATCH",
        body: { role },
      }),
      invalidatesTags: ["Members"],
    }),

    removeMember: builder.mutation({
      query: ({ workspaceSlug, userId }) => ({
        url: `/workspaces/${workspaceSlug}/members/${userId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Members"],
    }),

    inviteMember: builder.mutation({
      query: ({ workspaceSlug, email, role = "member" }) => ({
        url: `/workspaces/${workspaceSlug}/members/invite`,
        method: "POST",
        body: { email, role },
      }),
    }),

    leaveWorkspace: builder.mutation({
      query: (workspaceSlug) => ({ url: `/workspaces/${workspaceSlug}/leave`, method: "POST" }),
      invalidatesTags: ["Workspaces"],
    }),

    transferOwnership: builder.mutation({
      query: ({ workspaceSlug, user_id }) => ({
        url: `/workspaces/${workspaceSlug}/transfer-ownership`,
        method: "POST",
        body: { user_id },
      }),
      invalidatesTags: ["Workspaces", "Members"],
    }),

    getInviteByToken: builder.query<{ email: string; role: string }, string>({
      query: (token) => `/invites/${token}`,
    }),

    acceptInvite: builder.mutation({
      query: (token) => ({ url: `/invites/${token}/accept`, method: "POST" }),
      invalidatesTags: ["Workspaces"],
    }),
  }),
})

export const {
  useGetWorkspacesQuery,
  useCreateWorkspaceMutation,
  useGetWorkspaceQuery,
  useUpdateWorkspaceMutation,
  useDeleteWorkspaceMutation,
  useGetMembersQuery,
  useAddMemberMutation,
  useUpdateMemberRoleMutation,
  useRemoveMemberMutation,
  useInviteMemberMutation,
  useLeaveWorkspaceMutation,
  useTransferOwnershipMutation,
  useLazyGetInviteByTokenQuery,
  useAcceptInviteMutation,
} = workspaceApi