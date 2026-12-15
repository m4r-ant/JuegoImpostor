import { NextResponse } from "next/server"
import { getRoom, saveRoom } from "@/lib/rooms-store"
import { emitToSocket } from "@/lib/server-socket-client"

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const code = (await params).code
    const { speakerIndex } = await request.json()

    if (speakerIndex === undefined) {
      return NextResponse.json({ error: "speakerIndex is required" }, { status: 400 })
    }

    const room = getRoom(code)

    if (!room || !room.currentGame) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 })
    }

    // Update speaker index
    room.currentGame.currentSpeakerIndex = speakerIndex
    room.updatedAt = new Date()

    saveRoom(room)

    try {
      emitToSocket("speaker-changed", {
        roomId: room.id,
        speakerIndex,
        currentSpeakerId: room.currentGame.speakingOrder?.[speakerIndex],
      })
    } catch (err) {
      console.error("Failed to emit speaker-changed", err)
    }

    return NextResponse.json({ speakerIndex, status: "ok" })
  } catch (error) {
    console.error("Error updating speaker:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

