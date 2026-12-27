import { configureStore } from "@reduxjs/toolkit"
import { rtodoApi } from "./rtodo"
import { workspaceApi } from "./workspaceApi"
import { projectApi } from "./projectApi"

export const store = configureStore({
  reducer: {
    [rtodoApi.reducerPath]: rtodoApi.reducer,
    [workspaceApi.reducerPath]: workspaceApi.reducer,
    [projectApi.reducerPath]: projectApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      rtodoApi.middleware,
      workspaceApi.middleware,
      projectApi.middleware
    ),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
