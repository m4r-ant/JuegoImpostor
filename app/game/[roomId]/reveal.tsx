"use client"

import { useState, useEffect } from "react"
import { useWebsocket } from "@/hooks/use-websocket"
import { useRouter } from "next/navigation"
import type { Room } from "@/lib/types"

interface Props {
  room: Room
}

const REVEAL_DURATION = 5 // seconds - Solo para inocentes

export function ArtworkReveal({ room }: Props) {
  // try to get playerId from localStorage
  const playerId = typeof window !== 'undefined' ? localStorage.getItem('playerId') || undefined : undefined
  const { on, off, emit } = useWebsocket(room.id, playerId || undefined)
  const router = useRouter()
  
  const [timeLeft, setTimeLeft] = useState(REVEAL_DURATION)
  const [hidden, setHidden] = useState(false)
  const [isImpostor, setIsImpostor] = useState<boolean | null>(null)
  const [hasEmitted, setHasEmitted] = useState(false)

  // Determine if player is impostor and get artwork info
  const [artworkNameImageUrl, setArtworkNameImageUrl] = useState<string | null>(null)
  const [artworkImageUrl, setArtworkImageUrl] = useState<string | null>(null)
  
  useEffect(() => {
    if (!room.currentGame || !playerId) return
    const isImp = room.currentGame.impostorIds.includes(playerId)
    setIsImpostor(isImp)
    
    // Si es inocente, obtener la URL de la imagen del nombre de la obra y la imagen de la obra
    if (!isImp) {
      const player = room.players.find(p => p.id === playerId)
      if (player?.artworkImageUrl) {
        setArtworkNameImageUrl(player.artworkImageUrl) // Imagen con "id" (nombre)
        // Extraer el número de la obra del artworkImageUrl (ej: "/5id.jpg" -> "5")
        const artworkNumber = player.artworkImageUrl.replace('/','').replace('id.jpg','')
        setArtworkImageUrl(`/${artworkNumber}.jpg`) // Imagen sin "id" (obra)
      }
    }
  }, [room.currentGame, playerId, room.players])

  // Timer for reveal countdown - Solo para inocentes
  useEffect(() => {
    if (!room.currentGame || hidden || isImpostor) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setHidden(true)
          // Auto-advance to round phase after 5 seconds
          // First generate speaking order, then change phase
          setTimeout(async () => {
            try {
              // Generate speaking order first (this will be done when all players are ready)
              // Just change phase to round, the speaking order will be generated when players click ready
              await fetch(`/api/rooms/${room.code}/phase`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nextPhase: "round" }),
              })
              console.log("[ArtworkReveal] Changed phase to round")
              router.refresh()
            } catch (err) {
              console.error("Failed to change phase:", err)
            }
          }, 1000)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [room.currentGame, hidden, isImpostor, room.code, router])

  // Listen for phase changes
  useEffect(() => {
    const handlePhaseChanged = (data: any) => {
      console.log("[ArtworkReveal] phase-changed event:", data)
      setTimeout(() => {
        router.refresh()
      }, 500)
    }

    on("phase-changed", handlePhaseChanged)

    return () => {
      off("phase-changed")
    }
  }, [on, off, router])

  // Auto-advance impostors to round phase (they don't see anything)
  useEffect(() => {
    if (isImpostor) {
      // Impostors wait a bit then automatically advance
      const timer = setTimeout(() => {
        fetch(`/api/rooms/${room.code}/phase`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nextPhase: "round" }),
        })
          .then(() => {
            console.log("[ArtworkReveal] Impostor - Changed phase to round")
            router.refresh()
          })
          .catch((err) => console.error("Failed to change phase:", err))
      }, 6000) // Wait 6 seconds (5 for innocents + 1 buffer)

      return () => clearTimeout(timer)
    }
  }, [isImpostor, room.code, router])

  if (isImpostor === null) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
        <div className="text-white">Cargando...</div>
      </main>
    )
  }

  // Impostors don't see anything - just a waiting message
  if (isImpostor) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-red-500">Esperando...</h1>
            <p className="text-gray-300">Los inocentes están viendo sus obras asignadas.</p>
          </div>

          <div className="space-y-4">
            <div className="text-6xl font-bold text-gray-600">⏳</div>
            <p className="text-gray-400 text-sm">
              La ronda comenzará en breve
            </p>
          </div>
        </div>
      </main>
    )
  }

  // Inocentes ven su obra asignada por 5 segundos
  if (hidden) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-green-400">Obra Asignada</h1>
            <p className="text-gray-300">Preparándose para la ronda de descripciones...</p>
          </div>
        </div>
      </main>
    )
  }

  // Inocentes ven su obra asignada (imagen Y nombre) por 5 segundos
  return (
    <main className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
      <div className="max-w-3xl w-full space-y-6">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold text-green-400">Tu Obra Asignada</h1>
          <p className="text-gray-400 text-sm">Memoriza la imagen y el nombre de esta obra</p>
          <div className="text-5xl font-bold text-lime-400">{timeLeft}s</div>
        </div>

        {/* Artwork Image - Imagen de la obra (sin "id") */}
        {artworkImageUrl ? (
          <div className="bg-gray-800 rounded-lg p-6 border-2 border-lime-400">
            <p className="text-gray-400 text-sm mb-4 text-center">La imagen de tu obra:</p>
            <div className="aspect-square bg-gray-900 rounded overflow-hidden">
              <img 
                src={artworkImageUrl} 
                alt="Imagen de la obra" 
                className="w-full h-full object-contain" 
              />
            </div>
          </div>
        ) : null}

        {/* Artwork Name - Nombre de la obra (con "id") */}
        {artworkNameImageUrl ? (
          <div className="bg-gray-800 rounded-lg p-6 border-2 border-lime-400">
            <p className="text-gray-400 text-sm mb-4 text-center">El nombre de tu obra es:</p>
            <div className="aspect-video bg-gray-900 rounded overflow-hidden">
              <img 
                src={artworkNameImageUrl} 
                alt="Nombre de la obra" 
                className="w-full h-full object-contain" 
              />
            </div>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-lg p-6 border-2 border-lime-400">
            <p className="text-gray-400 text-center">Cargando obra asignada...</p>
          </div>
        )}

        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm text-center">
            Deberás describir esta obra sin mencionar su nombre
          </p>
        </div>
      </div>
    </main>
  )
}
