import { NextResponse } from "next/server"
import { getRoom, saveRoom } from "@/lib/rooms-store"
import { emitToSocket } from "@/lib/server-socket-client"

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const code = (await params).code
    const { playerId, description } = await request.json()

    if (!playerId || !description) {
      return NextResponse.json({ error: "playerId and description are required" }, { status: 400 })
    }

    if (description.trim().length === 0) {
      return NextResponse.json({ error: "Description cannot be empty" }, { status: 400 })
    }

    if (description.length > 200) {
      return NextResponse.json({ error: "Description too long (max 200 characters)" }, { status: 400 })
    }

    const room = getRoom(code)

    if (!room || !room.currentGame) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 })
    }

    // Check if it's this player's turn
    const currentSpeakerId = room.currentGame.speakingOrder?.[room.currentGame.currentSpeakerIndex || 0]
    if (currentSpeakerId !== playerId) {
      return NextResponse.json({ error: "Not your turn" }, { status: 403 })
    }

    // Save description
    room.currentGame.descriptions[playerId] = description.trim()
    room.updatedAt = new Date()

    saveRoom(room)

    try {
      emitToSocket("description-submitted", {
        roomId: room.id,
        playerId,
        description: description.trim(),
      })
    } catch (err) {
      console.error("Failed to emit description-submitted", err)
    }

    return NextResponse.json({ success: true, description: description.trim() })
  } catch (error) {
    console.error("Error submitting description:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

