// Game logic functions
import type { Player } from "./types"

export function calculateImpostorCount(playerCount: number): number {
  if (playerCount < 3) return 0
  if (playerCount <= 5) return 1
  if (playerCount <= 8) return 2
  if (playerCount <= 11) return 3
  return Math.floor(playerCount / 3)
}

export function assignRoles(players: Player[]): Player[] {
  const impostorCount = calculateImpostorCount(players.length)
  const shuffled = [...players].sort(() => Math.random() - 0.5)

  // Generar lista de números de obras disponibles (1-20)
  const availableArtworks = Array.from({ length: 20 }, (_, i) => i + 1)
  // Mezclar para asignar aleatoriamente
  const shuffledArtworks = [...availableArtworks].sort(() => Math.random() - 0.5)
  let artworkIndex = 0

  return shuffled.map((player, index) => {
    const isImpostor = index < impostorCount
    if (isImpostor) {
      return {
        ...player,
        role: "impostor" as const,
      }
    } else {
      // Asignar obra aleatoria a inocente
      const artworkNumber = shuffledArtworks[artworkIndex % shuffledArtworks.length]
      artworkIndex++
      return {
        ...player,
        role: "innocent" as const,
        artworkName: `Obra ${artworkNumber}`, // Nombre descriptivo
        artworkImageUrl: `/${artworkNumber}id.jpg`, // URL de la imagen con el nombre
      }
    }
  })
}

export function getRandomSector(): number {
  return Math.floor(Math.random() * 3) + 1
}

export function determineWinner(
  impostorIds: string[],
  alivePlayers: Player[],
  votedOutId?: string,
): { winner: "innocents" | "impostors" | "tie"; message: string } {
  // Count alive impostors and innocents
  const aliveImpostors = alivePlayers.filter((p) => impostorIds.includes(p.id))
  const aliveInnocents = alivePlayers.filter((p) => !impostorIds.includes(p.id))

  // Si no hay impostores vivos, los inocentes ganan
  if (aliveImpostors.length === 0) {
    return {
      winner: "innocents",
      message: "¡Los inocentes ganaron! Eliminaron a todos los impostores.",
    }
  }

  // Si no hay inocentes vivos, los impostores ganan
  if (aliveInnocents.length === 0) {
    return {
      winner: "impostors",
      message: "Los impostores ganan. Eliminaron a todos los inocentes.",
    }
  }

  // Si los impostores son iguales o más que los inocentes, los impostores ganan
  // (esto significa que los impostores pueden ganar fácilmente)
  if (aliveImpostors.length >= aliveInnocents.length) {
    return {
      winner: "impostors",
      message: `Los impostores ganan. ${aliveImpostors.length} impostores vs ${aliveInnocents.length} inocentes.`,
    }
  }

  // Si quedan más inocentes que impostores, el juego continúa
  return {
    winner: "tie",
    message: `El juego continúa. ${aliveInnocents.length} inocentes vs ${aliveImpostors.length} impostores.`,
  }
}

export function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

export function generateSpeakingOrder(players: Player[], impostorIds: string[]): string[] {
  // Filter only ALIVE players
  const alivePlayers = players.filter((p) => p.isAlive)
  
  // Separate innocents and impostors (only alive)
  const innocents = alivePlayers
    .filter((p) => !impostorIds.includes(p.id))
    .map((p) => p.id)
  const impostors = alivePlayers
    .filter((p) => impostorIds.includes(p.id))
    .map((p) => p.id)

  // Shuffle innocents
  const shuffledInnocents = [...innocents].sort(() => Math.random() - 0.5)
  
  // Impostors go last
  return [...shuffledInnocents, ...impostors]
}
