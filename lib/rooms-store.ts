import type { Room } from "./types"

// Singleton pattern: ensure rooms persists across module reloads
type RoomsStore = {
  rooms: Map<string, Room>
}

declare global {
  var roomsStore: RoomsStore | undefined
}

function getRoomsStore(): RoomsStore {
  if (!globalThis.roomsStore) {
    globalThis.roomsStore = {
      rooms: new Map<string, Room>(),
    }
  }
  return globalThis.roomsStore
}

export function saveRoom(room: Room) {
  const store = getRoomsStore()
  store.rooms.set(room.id, room)
  store.rooms.set(room.code, room)
}

export function getRoom(key: string): Room | undefined {
  const store = getRoomsStore()
  
  // Try exact match first (for roomId or code as-is)
  const direct = store.rooms.get(key)
  if (direct) {
    return direct
  }
  
  // Try uppercase (for room codes which are uppercase)
  const upper = store.rooms.get(key.toUpperCase())
  if (upper) {
    return upper
  }
  
  return undefined
}

export function listRooms(): Room[] {
  const store = getRoomsStore()
  return Array.from(new Set(store.rooms.values()))
}
