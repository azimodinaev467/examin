import type { InputHTMLAttributes } from "react"

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`flex h-10 w-full rounded-lg border border-[#303030] bg-[#141414] px-3 py-2 text-sm text-white placeholder:text-neutral-500 outline-none transition focus:border-[#3b9ed6] focus:ring-1 focus:ring-[#3b9ed6] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  )
}
