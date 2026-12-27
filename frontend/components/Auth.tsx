"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import type { ReactNode } from "react"

const Auth = ({ children }: { children: ReactNode }) => {
  const router = useRouter()
  const pathname = usePathname()
  const [token, setToken] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // localStorage танҳо дар браузер кор мекунад, барои ҳамин дар дохили useEffect мехонем
    const t = localStorage.getItem("token")
    setToken(t)
    setMounted(true)

    if (t && pathname === "/login") {
      router.replace("/")
    } else if (!t && pathname !== "/login" && pathname !== "/register") {
      router.replace("/login")
    }
  }, [pathname, router])

  // Саҳифаҳои login ва register бе token ҳам дарҳол кушода мешаванд
  if (pathname === "/login" || pathname === "/register") {
    return <div>{children}</div>
  }
  // То санҷиши token ба саҳифаҳои махфӣ роҳ намедиҳад
  if (!mounted) return null
  if (!token) return null

  return <div>{children}</div>
}

export default Auth