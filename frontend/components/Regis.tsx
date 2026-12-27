"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { useAddUserMutation } from "@/store/rtodo"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

interface RegistrationForm {
  name: string
  email: string
  pass: string
}

function getRegistrationError(error: unknown): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = error.data
    if (data && typeof data === "object") {
      if ("error" in data && data.error && typeof data.error === "object" && "message" in data.error && typeof data.error.message === "string") {
        return data.error.message
      }
      if ("message" in data && typeof data.message === "string") return data.message
    }
  }
  return "Ошибка регистрации"
}

const Regis = () => {
  const [addUser] = useAddUserMutation()
  const router = useRouter()
  const [errorMsg, setErrorMsg] = useState("")

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationForm>({
    defaultValues: { name: "", email: "", pass: "" },
  })

  const onSubmit = async (data: RegistrationForm) => {
    setErrorMsg("")
    const newUser = {
      name: data.name,
      email: data.email,
      password: data.pass,
    }
    try {
      await addUser(newUser).unwrap()
      router.replace("/login")
    } catch (error: unknown) {
      setErrorMsg(getRegistrationError(error))
    }
  }

  return (
    <div className="min-h-screen bg-[#141414] text-neutral-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#242424] border border-[#303030] text-lg font-semibold text-[#3b9ed6]">
            R
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Регистрация</h1>
          <p className="mt-1.5 text-sm text-neutral-400">Создайте аккаунт, чтобы начать работу</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-neutral-300 mb-1.5">Имя</label>
            <Input
              id="name"
              type="text"
              placeholder="Ваше имя"
              {...register("name", { required: "Введите имя" })}
            />
            {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-neutral-300 mb-1.5">Email</label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              {...register("email", { required: "Введите email" })}
            />
            {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="pass" className="block text-sm font-medium text-neutral-300 mb-1.5">Пароль</label>
            <Input
              id="pass"
              type="password"
              placeholder="Минимум 8 символов"
              {...register("pass", {
                required: "Введите пароль",
                minLength: { value: 8, message: "Минимум 8 символов" },
              })}
            />
            {errors.pass && <p className="mt-1 text-xs text-red-400">{errors.pass.message}</p>}
          </div>

          {errorMsg && <p className="text-sm text-red-400">{errorMsg}</p>}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#3b9ed6] hover:bg-[#338ec2] text-white py-2.5"
          >
            {isSubmitting ? "Создание..." : "Создать аккаунт"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-400">
          Уже есть аккаунт?{" "}
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="font-medium text-[#3b9ed6] hover:underline cursor-pointer"
          >
            Войти
          </button>
        </p>
      </div>
    </div>
  )
}

export default Regis