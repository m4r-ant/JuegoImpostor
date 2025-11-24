import { notFound } from "next/navigation"
import { ArtworkReveal } from "./reveal"
import { DescriptionRound } from "./round"
import { GameResults } from "./results"
import { Lobby } from "./lobby"
import { VotingPanel } from "./voting"
import { VotingResult } from "./voting-result"
import { SectorAnnouncement } from "./sector"
import { SpeakingRound } from "./speaking"
import { ViewAllArtworks } from "./view-all-artworks"
import { MeetingPoint } from "./meeting-point"
import { GameWrapper } from "./game-wrapper"
import { getRoom } from "@/lib/rooms-store"

interface PageProps {
  params: Promise<{ roomId: string }>
}

export default async function GamePage({ params }: PageProps) {
  const { roomId } = await params
  const room = getRoom(roomId)

  if (!room) {
    notFound()
  }

  let content
  switch (room.status) {
    case "waiting":
      content = <Lobby room={room} />
      break
    case "sector":
      content = <SectorAnnouncement room={room} />
      break
    case "view-all-artworks":
      content = <ViewAllArtworks room={room} />
      break
    case "meeting-point":
      content = <MeetingPoint room={room} />
      break
    case "revealing":
      content = <ArtworkReveal room={room} />
      break
    case "round":
      content = <SpeakingRound room={room} />
      break
    case "voting":
      content = <VotingPanel room={room} />
      break
    case "voting-result":
      content = <VotingResult room={room} />
      break
    case "finished":
      content = <GameResults room={room} />
      break
    default:
      content = <Lobby room={room} />
  }

  return <GameWrapper roomId={room.id}>{content}</GameWrapper>
}
