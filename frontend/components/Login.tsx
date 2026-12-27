"use client"

import { useState } from "react"
import axios from "axios"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { Mail, Lock, Eye, EyeOff, Layers, ArrowRight } from "lucide-react"

interface LoginForm {
  email: string
  pass: string
}

const Login = () => {
  const router = useRouter()
  const [showPass, setShowPass] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginForm>({
    defaultValues: { email: "", pass: "" },
  })

  const onSubmit = async (data: LoginForm) => {
    setErrorMsg("")
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:3000/api/v1"}/auth/login`,
        { email: data.email, password: data.pass }
      )
      localStorage.setItem("token", res.data.access_token)
      router.replace("/")
    } catch (error) {
      setErrorMsg("Неверный email или пароль")
    }
  }

  return (
    <div className="min-h-screen bg-[#141414] text-neutral-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#242424] border border-[#303030] text-[#3b9ed6]">
            <Layers size={22} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Вход в аккаунт</h1>
          <p className="mt-1.5 text-sm text-neutral-400">Введите email и пароль, чтобы продолжить</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-neutral-300 mb-1.5">Email</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#303030] bg-[#141414] py-2.5 pl-10 pr-4 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#3b9ed6]"
                {...register("email", { required: "Введите email" })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="pass" className="block text-sm font-medium text-neutral-300 mb-1.5">Пароль</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                id="pass"
                type={showPass ? "text" : "password"}
                placeholder="Введите пароль"
                className="w-full rounded-lg border border-[#303030] bg-[#141414] py-2.5 pl-10 pr-11 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#3b9ed6]"
                {...register("pass", { required: "Введите пароль" })}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 cursor-pointer"
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {errorMsg && <p className="text-sm text-red-400">{errorMsg}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#3b9ed6] hover:bg-[#338ec2] disabled:opacity-60 px-4 py-2.5 text-sm font-medium text-white cursor-pointer"
          >
            <span>{isSubmitting ? "Вход..." : "Войти"}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-400">
          Нет аккаунта?{" "}
          <button
            type="button"
            onClick={() => router.push("/register")}
            className="font-medium text-[#3b9ed6] hover:underline cursor-pointer"
          >
            Зарегистрироваться
          </button>
        </p>
      </div>
    </div>
  )
}

export default Login