"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useWebsocket } from "@/hooks/use-websocket"

interface GameWrapperProps {
  roomId: string
  children: React.ReactNode
}

/**
 * Wrapper component that listens for game state changes and refreshes the page
 * This ensures all players see the latest game state without manual refresh
 */
export function GameWrapper({ roomId, children }: GameWrapperProps) {
  const router = useRouter()
  const playerId = typeof window !== "undefined" ? localStorage.getItem("playerId") || undefined : undefined
  const { on, off } = useWebsocket(roomId, playerId || undefined)

  useEffect(() => {
    // Listen for game state changes
    const handleGameStarted = (data: any) => {
      console.log("[GameWrapper] game-started event, refreshing...")
      // Small delay to ensure server state is updated
      setTimeout(() => {
        router.refresh()
      }, 500)
    }

    const handlePhaseChanged = (data: any) => {
      console.log("[GameWrapper] phase-changed event:", data?.phase, "refreshing...")
      // Small delay to ensure server state is updated
      setTimeout(() => {
        router.refresh()
      }, 500)
    }

    const handlePlayerReady = (data: any) => {
      console.log("[GameWrapper] player-ready event, refreshing...")
      // Refresh when players are ready to ensure we see the updated state
      setTimeout(() => {
        router.refresh()
      }, 500)
    }

    const handleVotingComplete = (data: any) => {
      console.log("[GameWrapper] voting-complete event, refreshing...")
      setTimeout(() => {
        router.refresh()
      }, 1000)
    }

    // Register event listeners
    on("game-started", handleGameStarted)
    on("phase-changed", handlePhaseChanged)
    on("player-ready", handlePlayerReady)
    on("voting-complete", handleVotingComplete)

    // Polling as backup (every 5 seconds) to catch any missed updates
    // This ensures the page stays in sync even if WebSocket events are missed
    const pollInterval = setInterval(() => {
      router.refresh()
    }, 5000)

    return () => {
      off("game-started")
      off("phase-changed")
      off("player-ready")
      off("voting-complete")
      clearInterval(pollInterval)
    }
  }, [on, off, router, roomId])

  return <>{children}</>
}

