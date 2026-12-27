"use client"

import type { ReactNode } from "react"
import { Provider } from "react-redux"
import { store } from "@/store/store"
import Auth from "@/components/Auth"

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <Auth>{children}</Auth>
    </Provider>
  )
}
