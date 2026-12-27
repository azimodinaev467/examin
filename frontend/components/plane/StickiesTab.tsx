"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"

const COLORS = [
  { value: "#27272a", name: "Gray" },
  { value: "#422006", name: "Yellow" },
  { value: "#172554", name: "Blue" },
  { value: "#14532d", name: "Green" },
  { value: "#4c1d95", name: "Purple" },
]

interface StickiesTabProps {
  workspaceSlug: string
}

interface StickyNote {
  id: number
  text: string
  color: string
}

interface StickyForm {
  text: string
  color: string
}

const StickiesTab = ({ workspaceSlug }: StickiesTabProps) => {
  const storageKey = `stickies_${workspaceSlug}`
  const [notes, setNotes] = useState<StickyNote[]>([])
  const { register, handleSubmit, reset } = useForm<StickyForm>({
    defaultValues: { color: COLORS[0].value },
  })

  useEffect(() => {
    const saved = localStorage.getItem(storageKey)
    if (saved) setNotes(JSON.parse(saved) as StickyNote[])
  }, [storageKey])

  const saveNotes = (next: StickyNote[]) => {
    setNotes(next)
    localStorage.setItem(storageKey, JSON.stringify(next))
  }

  const onSubmit = (data: StickyForm) => {
    const note: StickyNote = { id: Date.now(), text: data.text, color: data.color }
    saveNotes([note, ...notes])
    reset()
  }

  const removeNote = (id: number) => {
    saveNotes(notes.filter((n) => n.id !== id))
  }

  const colorOptions = []
  for (let i = 0; i < COLORS.length; i++) {
    colorOptions.push(
      <option key={COLORS[i].value} value={COLORS[i].value}>
        {COLORS[i].name}
      </option>
    )
  }

  return (
    <div className="max-w-4xl space-y-5">
      <h2 className="text-lg font-semibold">Stickies</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-wrap gap-2">
        <input
          {...register("text", { required: true })}
          placeholder="Быстрая заметка..."
          className="flex-1 rounded border border-[#303036] bg-[#161618] px-3 py-2 text-sm"
        />
        <select
          {...register("color")}
          className="rounded border border-[#303036] bg-[#161618] px-2 text-sm"
        >
          {colorOptions}
        </select>
        <button className="rounded bg-[#3b9ed6] px-4 py-2 text-sm font-medium text-[#0c1419] cursor-pointer">
          + Sticky
        </button>
      </form>

      {notes.length === 0 ? (
        <p className="text-sm text-neutral-500">Заметок пока нет</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {notes.map((n) => (
            <div
              key={n.id}
              style={{ backgroundColor: n.color }}
              className="rounded-lg border border-white/10 p-4 flex flex-col justify-between min-h-28"
            >
              <p className="text-sm whitespace-pre-wrap">{n.text}</p>
              <button
                onClick={() => removeNote(n.id)}
                className="mt-3 self-end text-xs text-neutral-300 hover:text-red-300 cursor-pointer"
              >
                Удалить
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default StickiesTab