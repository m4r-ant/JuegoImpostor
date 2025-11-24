"use client"

import { useRouter } from "next/navigation"
import type { Room } from "@/lib/types"

interface Props {
  room: Room
}

export function GameResults({ room }: Props) {
  const router = useRouter()

  const gameResult = room.currentGame?.result
  const impostorsWon = gameResult === "impostors_escaped"
  const innocentsWon = gameResult === "impostors_caught"
  
  const impostorIds = room.currentGame?.impostorIds || []
  const alivePlayers = room.players.filter(p => p.isAlive)
  const deadPlayers = room.players.filter(p => !p.isAlive)

  const handlePlayAgain = () => {
    router.push("/")
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
      <div className="max-w-2xl w-full text-center space-y-6">
        {/* Result */}
        <div className="space-y-4">
          {innocentsWon ? (
            <>
              <h1 className="text-5xl font-bold text-green-400" style={{ fontFamily: "monospace" }}>
                ¡INOCENTES GANAN! 🎉
              </h1>
              <p className="text-gray-300 text-lg">Eliminaron a todos los impostores</p>
            </>
          ) : impostorsWon ? (
            <>
              <h1 className="text-5xl font-bold text-red-400" style={{ fontFamily: "monospace" }}>
                ¡IMPOSTORES GANAN! 🎭
              </h1>
              <p className="text-gray-300 text-lg">Los impostores lograron escapar</p>
            </>
          ) : (
            <>
              <h1 className="text-5xl font-bold text-yellow-400" style={{ fontFamily: "monospace" }}>
                JUEGO TERMINADO
              </h1>
              <p className="text-gray-300 text-lg">El juego ha finalizado</p>
            </>
          )}
        </div>

        {/* Game Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm">Ronda Final</p>
            <p className="text-2xl font-bold text-lime-400">{room.currentGame?.round || 0}</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm">Jugadores Restantes</p>
            <p className="text-2xl font-bold text-lime-400">{alivePlayers.length}</p>
          </div>
        </div>

        {/* Players List - Show roles */}
        <div className="text-left space-y-4">
          <h2 className="text-lg font-bold text-gray-300">Jugadores</h2>
          
          {/* Impostors */}
          {impostorIds.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-red-400 mb-2">🎭 Impostores</h3>
              <div className="space-y-2">
                {room.players
                  .filter(p => impostorIds.includes(p.id))
                  .map((player) => (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between px-4 py-2 rounded-lg border ${
                        player.isAlive
                          ? "bg-red-900 bg-opacity-20 border-red-700"
                          : "bg-gray-800 border-gray-700 opacity-60"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-white">{player.username}</span>
                        {!player.isAlive && <span className="text-xs text-gray-500">(Eliminado)</span>}
                      </div>
                      <span className={`font-bold ${player.isAlive ? "text-red-400" : "text-gray-500"}`}>
                        {player.isAlive ? "Vivo" : "Muerto"}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Innocents */}
          <div>
            <h3 className="text-sm font-bold text-green-400 mb-2">😇 Inocentes</h3>
            <div className="space-y-2">
              {room.players
                .filter(p => !impostorIds.includes(p.id))
                .map((player) => (
                  <div
                    key={player.id}
                    className={`flex items-center justify-between px-4 py-2 rounded-lg border ${
                      player.isAlive
                        ? "bg-green-900 bg-opacity-20 border-green-700"
                        : "bg-gray-800 border-gray-700 opacity-60"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-white">{player.username}</span>
                      {!player.isAlive && <span className="text-xs text-gray-500">(Eliminado)</span>}
                    </div>
                    <span className={`font-bold ${player.isAlive ? "text-green-400" : "text-gray-500"}`}>
                      {player.isAlive ? "Vivo" : "Muerto"}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Button */}
        <button
          onClick={handlePlayAgain}
          className="w-full px-6 py-3 bg-lime-400 text-black font-bold rounded-lg hover:bg-lime-300 transition-colors"
        >
          Volver al Menú
        </button>
      </div>
    </main>
  )
}
