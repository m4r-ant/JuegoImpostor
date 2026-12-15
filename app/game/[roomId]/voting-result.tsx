"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useWebsocket } from "@/hooks/use-websocket"
import type { Room } from "@/lib/types"

interface Props {
  room: Room
}

export function VotingResult({ room }: Props) {
  const router = useRouter()
  const [countdown, setCountdown] = useState(3)
  const playerId = typeof window !== "undefined" ? localStorage.getItem("playerId") || undefined : undefined
  const { on, off } = useWebsocket(room.id, playerId || undefined)

  const votedOutId = room.currentGame?.votedOutId
  const votedOutPlayer = room.players.find((p) => p.id === votedOutId)
  const wasImpostor = room.currentGame?.impostorIds.includes(votedOutId || "") || false

  // Listen for phase changes
  useEffect(() => {
    const handlePhaseChanged = (data: any) => {
      console.log("[VotingResult] phase-changed event:", data)
      router.refresh()
    }

    on("phase-changed", handlePhaseChanged)

    return () => {
      off("phase-changed")
    }
  }, [on, off, router])

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          // Determine next phase and update
          const updateAndRefresh = async () => {
            try {
              let nextPhase: string
              
              // If game is finished, go to results
              if (room.status === "finished" || room.currentGame?.result) {
                nextPhase = "finished"
              } else {
                // Continue to next round - start from view-all-artworks again
                nextPhase = "view-all-artworks"
              }

              await fetch(`/api/rooms/${room.code}/phase`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nextPhase }),
              })

              router.refresh()
            } catch (error) {
              console.error("Error updating phase:", error)
              router.refresh()
            }
          }

          updateAndRefresh()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [router, room.code, room.status, room.currentGame?.result])

  return (
    <main className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="space-y-4">
          <h1 className="text-3xl font-bold text-white">Votación Completa</h1>
          
          {votedOutPlayer ? <div className="bg-gray-800 rounded-lg p-6 border-2" style={{ borderColor: wasImpostor ? "#ef4444" : "#fbbf24" }}>
            <p className="text-gray-400 text-sm mb-2">Fue eliminado:</p>
            <h2 className="text-4xl font-bold" style={{ color: wasImpostor ? "#ef4444" : "#fbbf24" }}>
              {votedOutPlayer?.username}
            </h2>
            <p className="text-gray-300 text-lg mt-2">
              {wasImpostor ? "🎭 Era Impostor" : "😇 Era Inocente"}
            </p>
          </div> : <p className="text-gray-300">Empate. Todos siguen en la partida.</p>}
        </div>

        <div className="space-y-2">
          <p className="text-gray-400">Continuando en</p>
          <div className="text-5xl font-bold text-lime-400">{countdown}s</div>
        </div>

        {room.status === "finished" || room.currentGame?.result ? (
          <div className="p-4 bg-red-900 bg-opacity-30 border border-red-700 rounded-lg text-red-300">
            <p className="font-bold text-lg">¡Juego Finalizado!</p>
            <p className="text-sm mt-2">
              {room.currentGame?.result === "impostors_escaped" 
                ? "🎭 Los impostores ganan" 
                : "😇 Los inocentes ganan"}
            </p>
            <p className="text-xs mt-2 text-gray-400">
              Redirigiendo a resultados...
            </p>
          </div>
        ) : (
          <div className="p-4 bg-blue-900 bg-opacity-30 border border-blue-700 rounded-lg text-blue-300">
            <p className="text-sm font-bold">El juego continúa</p>
            <p className="text-xs mt-1">Ronda {room.currentGame?.round || 0}</p>
            <p className="text-xs mt-1 text-gray-400">
              {room.players.filter(p => p.isAlive).length} jugadores restantes
            </p>
          </div>
        )}
      </div>
    </main>
  )
}
