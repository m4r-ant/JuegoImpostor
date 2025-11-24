"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useWebsocket } from "@/hooks/use-websocket"
import type { Room } from "@/lib/types"

interface Props {
  room: Room
}

const VIEW_DURATION = 60 // seconds (1 minuto)

export function ViewAllArtworks({ room }: Props) {
  const router = useRouter()
  const playerId = typeof window !== "undefined" ? localStorage.getItem("playerId") || undefined : undefined
  const { on, off } = useWebsocket(room.id, playerId || undefined)
  const [timeLeft, setTimeLeft] = useState(VIEW_DURATION)

  // Listen for phase changes
  useEffect(() => {
    const handlePhaseChanged = (data: any) => {
      console.log("[ViewAllArtworks] phase-changed event:", data)
      setTimeout(() => {
        router.refresh()
      }, 500)
    }

    on("phase-changed", handlePhaseChanged)

    return () => {
      off("phase-changed")
    }
  }, [on, off, router])

  // Timer to auto-advance to meeting point
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          // Auto-advance to meeting point
          fetch(`/api/rooms/${room.code}/phase`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nextPhase: "meeting-point" }),
          })
            .then(() => {
              console.log("[ViewAllArtworks] Changed phase to meeting-point")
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
      <div className="max-w-2xl w-full text-center space-y-8">
        {/* Header */}
        <div className="space-y-4">
          <h1 className="text-5xl font-bold text-lime-400" style={{ fontFamily: "monospace" }}>
            Vean las Obras
          </h1>
          <div className="text-7xl font-bold text-lime-400">{timeLeft}s</div>
          <p className="text-gray-300 text-lg">Observen todas las obras dentro del museo</p>
        </div>

        {/* Instructions */}
        <div className="bg-gray-800 rounded-lg p-8 border-2 border-lime-400 space-y-4">
          <p className="text-gray-300 text-lg">
            Diríjanse al museo y observen todas las obras disponibles.
          </p>
          <p className="text-gray-400 text-sm">
            Tienen {timeLeft} segundos para explorar las obras en el museo.
          </p>
          <p className="text-gray-400 text-sm">
            Los inocentes recibirán su obra asignada después de esta fase.
          </p>
        </div>

        {/* Countdown visual */}
        <div className="w-full bg-gray-700 rounded-full h-4 overflow-hidden">
          <div
            className="bg-lime-400 h-full transition-all duration-1000"
            style={{
              width: `${((VIEW_DURATION - timeLeft) / VIEW_DURATION) * 100}%`,
            }}
          />
        </div>
      </div>
    </main>
  )
}

