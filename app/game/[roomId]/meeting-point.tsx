"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useWebsocket } from "@/hooks/use-websocket"
import type { Room } from "@/lib/types"

interface Props {
  room: Room
}

const MEETING_POINT_DURATION = 20 // seconds

export function MeetingPoint({ room }: Props) {
  const router = useRouter()
  const playerId = typeof window !== "undefined" ? localStorage.getItem("playerId") || undefined : undefined
  const { on, off } = useWebsocket(room.id, playerId || undefined)
  const [timeLeft, setTimeLeft] = useState(MEETING_POINT_DURATION)

  // Listen for phase changes
  useEffect(() => {
    const handlePhaseChanged = (data: any) => {
      console.log("[MeetingPoint] phase-changed event:", data)
      setTimeout(() => {
        router.refresh()
      }, 500)
    }

    on("phase-changed", handlePhaseChanged)

    return () => {
      off("phase-changed")
    }
  }, [on, off, router])

  // Timer to auto-advance to revealing phase
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          // Auto-advance to revealing phase
          fetch(`/api/rooms/${room.code}/phase`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nextPhase: "revealing" }),
          })
            .then(() => {
              console.log("[MeetingPoint] Changed phase to revealing")
              router.refresh()
            })
            .catch((err) => console.error("Failed to change phase:", err))
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [room.code, router])

  return (
    <main className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="space-y-4">
          <h1 className="text-5xl font-bold text-lime-400" style={{ fontFamily: "monospace" }}>
            Regresar a Punto de Encuentro
          </h1>
          <p className="text-gray-300 text-lg">Prepárense para la siguiente fase</p>
        </div>

        <div className="space-y-2">
          <p className="text-gray-400">Continuando en</p>
          <div className="text-6xl font-bold text-lime-400">{timeLeft}s</div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">
            Los inocentes verán su obra asignada en breve
          </p>
        </div>
      </div>
    </main>
  )
}

