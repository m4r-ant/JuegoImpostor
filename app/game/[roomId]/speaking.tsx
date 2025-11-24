"use client"

import { useState, useEffect } from "react"
import { useWebsocket } from "@/hooks/use-websocket"
import type { Room } from "@/lib/types"
import { useRouter } from "next/navigation"

interface Props {
  room: Room
}

const SPEAK_DURATION = 20 // seconds per speaker

export function SpeakingRound({ room }: Props) {
  const playerId = typeof window !== "undefined" ? localStorage.getItem("playerId") || undefined : undefined
  const { on, off } = useWebsocket(room.id, playerId || undefined)
  const router = useRouter()

  // Initialize from server state
  const initialSpeakerIndex = room.currentGame?.currentSpeakerIndex ?? 0
  const [currentSpeakerIndex, setCurrentSpeakerIndex] = useState(initialSpeakerIndex)
  const [timeLeft, setTimeLeft] = useState(SPEAK_DURATION)
  const [roundComplete, setRoundComplete] = useState(false)

  const speakingOrder = room.currentGame?.speakingOrder || []
  const currentSpeakerId = speakingOrder[currentSpeakerIndex]
  const currentSpeaker = room.players.find((p) => p.id === currentSpeakerId && p.isAlive)
  const isMyTurn = currentSpeakerId === playerId
  const isImpostor = room.currentGame?.impostorIds.includes(playerId || "") || false
  
  // If no speaking order yet, wait for it to be generated
  if (!speakingOrder.length) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="text-6xl font-bold text-lime-400">⏳</div>
          <p className="text-gray-300">Preparando ronda de descripciones...</p>
          <p className="text-gray-400 text-sm">Generando orden de habla...</p>
        </div>
      </main>
    )
  }
  
  // Debug: Log players and speaking order
  useEffect(() => {
    console.log("[SpeakingRound] Players:", room.players.map(p => ({ id: p.id, username: p.username })))
    console.log("[SpeakingRound] Speaking order:", speakingOrder)
    console.log("[SpeakingRound] Current speaker ID:", currentSpeakerId)
    console.log("[SpeakingRound] Current speaker:", currentSpeaker)
  }, [room.players, speakingOrder, currentSpeakerId, currentSpeaker])

  // Sync with server state when it changes
  useEffect(() => {
    if (room.currentGame?.currentSpeakerIndex !== undefined) {
      const serverIndex = room.currentGame.currentSpeakerIndex
      if (serverIndex !== currentSpeakerIndex) {
        setCurrentSpeakerIndex(serverIndex)
        setTimeLeft(SPEAK_DURATION) // Reset timer when speaker changes
      }
    }
  }, [room.currentGame?.currentSpeakerIndex])

  // Timer for current speaker
  useEffect(() => {
    if (roundComplete || !speakingOrder.length || currentSpeakerIndex >= speakingOrder.length) {
      if (currentSpeakerIndex >= speakingOrder.length && !roundComplete) {
        setRoundComplete(true)
      }
      return
    }

    // Reset timer when speaker index changes
    setTimeLeft(SPEAK_DURATION)

    let timerId: NodeJS.Timeout | null = null

    const startTimer = () => {
      timerId = setInterval(() => {
        setTimeLeft((prev) => {
          const newTime = prev - 1
          
          if (newTime <= 0) {
            // Timer finished, move to next speaker
            // If current speaker hasn't submitted, they lose their turn
            const nextIndex = currentSpeakerIndex + 1
            
            if (nextIndex >= speakingOrder.length) {
              // Round complete
              setRoundComplete(true)
              if (timerId) clearInterval(timerId)
              return 0
            }
            
            // Update server state for next speaker
            fetch(`/api/rooms/${room.code}/update-speaker`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ speakerIndex: nextIndex }),
            }).catch((err) => console.error("Failed to update speaker index:", err))
            
            // Update local state
            setCurrentSpeakerIndex(nextIndex)
            if (timerId) clearInterval(timerId)
            return SPEAK_DURATION
          }
          
          return newTime
        })
      }, 1000)
    }

    startTimer()

    return () => {
      if (timerId) clearInterval(timerId)
    }
  }, [currentSpeakerIndex, speakingOrder.length, roundComplete, room.code])

  // Listen for phase changes and speaker changes
  useEffect(() => {
    const handlePhaseChanged = (data: any) => {
      console.log("[SpeakingRound] phase-changed event:", data)
      // Refresh for any phase change
      setTimeout(() => {
        router.refresh()
      }, 500)
    }

    const handleSpeakerChanged = (data: any) => {
      console.log("[SpeakingRound] speaker-changed event:", data)
      if (data?.speakerIndex !== undefined) {
        setCurrentSpeakerIndex(data.speakerIndex)
        setTimeLeft(SPEAK_DURATION)
      }
    }

    on("phase-changed", handlePhaseChanged)
    on("speaker-changed", handleSpeakerChanged)

    return () => {
      off("phase-changed")
      off("speaker-changed")
    }
  }, [on, off, router])

  // Auto-advance to voting when round is complete
  useEffect(() => {
    if (!roundComplete) return

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/rooms/${room.code}/phase`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nextPhase: "voting" }),
        })

        if (!response.ok) {
          console.error("[SpeakingRound] Failed to advance to voting")
        }
      } catch (error) {
        console.error("[SpeakingRound] Error advancing to voting:", error)
      }
    }, 2000) // 2 second delay before advancing

    return () => clearTimeout(timer)
  }, [roundComplete, room.code])

  return (
    <main className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
      <div className="max-w-2xl w-full text-center space-y-8">
        {roundComplete ? (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold text-lime-400">Ronda Completada</h1>
              <p className="text-gray-400">Todos han dado su pista</p>
            </div>

            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <p className="text-gray-300 text-center text-lg">
                Ahora es momento de votar. Piensa en las pistas que escuchaste y decide quién crees que es el impostor.
              </p>
            </div>

            <div className="text-gray-400 text-center">
              <p>Pasando a votación en 3 segundos...</p>
            </div>
          </div>
        ) : (
          <>
            {isMyTurn ? (
              // My turn - speak out loud
              <div className="space-y-8">
                <div className="space-y-4">
                  <h1 className="text-4xl font-bold text-lime-400">Tu Turno</h1>
                  <div className="bg-gradient-to-b from-lime-400 to-lime-500 rounded-lg p-8">
                    <h2 className="text-5xl font-bold text-black">HABLA AHORA</h2>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-gray-300 text-lg">
                    {isImpostor 
                      ? "🎭 Eres el impostor. Di una pista que parezca creíble sobre la obra."
                      : "😇 Di una pista sobre tu obra asignada (sin mencionar el nombre)."}
                  </p>
                </div>

                {/* Timer */}
                <div className="space-y-2">
                  <div className="text-8xl font-bold text-lime-400">{timeLeft}s</div>
                  <p className="text-gray-400 text-sm">
                    Jugador {currentSpeakerIndex + 1} de {speakingOrder.length}
                  </p>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-lime-400 h-full transition-all duration-500"
                    style={{
                      width: `${((SPEAK_DURATION - timeLeft) / SPEAK_DURATION) * 100}%`,
                    }}
                  />
                </div>

                <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                  <p className="text-gray-400 text-sm text-center">
                    Habla en voz alta para que todos escuchen tu pista
                  </p>
                </div>
              </div>
            ) : (
              // Not my turn - show who's speaking
              <div className="space-y-6">
                <div className="space-y-4">
                  <p className="text-gray-400 text-lg">Hablando ahora:</p>
                  <div className="bg-gradient-to-b from-lime-400 to-lime-500 rounded-lg p-8">
                    <h2 className="text-5xl font-bold text-black">{currentSpeaker?.username || "Jugador"}</h2>
                  </div>
                </div>

                <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                  <p className="text-gray-300 text-center">
                    Escucha la pista que está dando {currentSpeaker?.username || "el jugador"}
                  </p>
                </div>

                {/* Timer */}
                <div className="space-y-2">
                  <div className="text-7xl font-bold text-lime-400">{timeLeft}s</div>
                  <p className="text-gray-400 text-sm">
                    Jugador {currentSpeakerIndex + 1} de {speakingOrder.length}
                  </p>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-lime-400 h-full transition-all duration-500"
                    style={{
                      width: `${((SPEAK_DURATION - timeLeft) / SPEAK_DURATION) * 100}%`,
                    }}
                  />
                </div>

                {/* Speakers waiting */}
                <div className="space-y-2">
                  <p className="text-gray-400 text-sm">Próximos a hablar:</p>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {speakingOrder.slice(currentSpeakerIndex + 1).map((speakerId, idx) => {
                      const speaker = room.players.find((p) => p.id === speakerId)
                      return (
                        <div
                          key={speakerId}
                          className="px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 text-gray-300 text-sm"
                        >
                          {speaker?.username || "Jugador"} - #{currentSpeakerIndex + idx + 2}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
