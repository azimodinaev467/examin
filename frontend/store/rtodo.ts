import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:3000/api/v1"

export const rtodoApi = createApi({
  reducerPath: "rtodoApi",
  baseQuery: fetchBaseQuery({
    baseUrl: API_URL,
  }),
  endpoints: (builder) => ({
    addUser: builder.mutation<any, any>({
      query: (newUser) => ({
        url: "/auth/register",
        method: "POST",
        body: {
          email: newUser.email,
          password: newUser.password,
          display_name: newUser.display_name || newUser.name,
        },
      }),
    }),
  }),
})

export const { useAddUserMutation } = rtodoApi
