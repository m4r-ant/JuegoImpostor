import { NextResponse } from "next/server"
import { getRoom, saveRoom } from "@/lib/rooms-store"
import { emitToSocket } from "@/lib/server-socket-client"
import { determineWinner } from "@/lib/game-logic"

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const body = await request.json().catch(() => null)
  const { playerId, votedForId } = body ?? {}
  const room = getRoom(code)
  if (!room) return NextResponse.json({ error: "Sala no encontrada." }, { status: 404 })

  const game = room.currentGame
  if (!game || room.status !== "voting") {
    return NextResponse.json({ error: "La votación no está abierta." }, { status: 409 })
  }

  const alive = room.players.filter((player) => player.isAlive)
  const aliveIds = new Set(alive.map((player) => player.id))
  if (!aliveIds.has(playerId) || !aliveIds.has(votedForId) || playerId === votedForId) {
    return NextResponse.json({ error: "Elige a otro participante activo." }, { status: 400 })
  }
  if (Object.hasOwn(game.votes, playerId)) {
    return NextResponse.json({ error: "Ya registraste tu voto." }, { status: 409 })
  }

  game.votes[playerId] = votedForId
  const totalVotes = Object.keys(game.votes).length
  const allVoted = totalVotes === alive.length
  room.updatedAt = new Date()

  if (allVoted) {
    const voteCounts: Record<string, number> = {}
    for (const id of Object.values(game.votes)) {
      voteCounts[id] = (voteCounts[id] ?? 0) + 1
    }
    const highest = Math.max(...Object.values(voteCounts))
    const tied = Object.keys(voteCounts).filter((id) => voteCounts[id] === highest)
    const eliminated = tied.length === 1 ? alive.find((player) => player.id === tied[0]) : undefined
    game.votedOutId = eliminated?.id
    if (eliminated) eliminated.isAlive = false

    const activePlayers = alive.filter((player) => player.isAlive)
    const { winner } = determineWinner(game.impostorIds, activePlayers)
    room.status = game.status = winner === "tie" ? "voting-result" : "finished"

    if (winner === "tie") {
      game.round += 1
      game.votes = {}
      game.readyPlayers = []
      game.descriptions = {}
      game.speakingOrder = undefined
      game.currentSpeakerIndex = undefined
    } else {
      game.result = winner === "innocents" ? "impostors_caught" : "impostors_escaped"
    }

    emitToSocket("voting-complete", {
      roomId: room.id,
      votedOutId: game.votedOutId,
      votes: voteCounts,
      result: winner,
      gameFinished: room.status === "finished",
    })
    emitToSocket("phase-changed", { roomId: room.id, phase: room.status, result: game.result })
  }

  saveRoom(room)
  return NextResponse.json({ allVoted, totalVotes })
}
