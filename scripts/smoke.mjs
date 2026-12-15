import assert from 'node:assert/strict'
import { once } from 'node:events'
import { io } from 'socket.io-client'

const origin = process.env.DEMO_ORIGIN ?? 'http://localhost:3000'
const socketOrigin = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:4000'

async function post(path, body, status = 200) {
  const response = await fetch(origin + '/api/rooms' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  })
  const result = await response.json()
  assert.equal(response.status, status, JSON.stringify(result))
  return result
}

const room = await post('', { username: 'Anfitrión demo' })
const socket = io(socketOrigin, {
  auth: { roomId: room.roomId, playerId: room.playerId },
  reconnection: false,
  timeout: 5000,
})

async function expectEvent(name, action) {
  const pending = once(socket, name, { signal: AbortSignal.timeout(5000) })
  const [result, [event]] = await Promise.all([action(), pending])
  assert.equal(event.roomId, room.roomId)
  return { result, event }
}

try {
  await once(socket, 'connect', { signal: AbortSignal.timeout(5000) })
  await post('/' + room.code + '/start', {}, 409)

  const join = '/' + room.code + '/join'
  await post(join, { username: '   ' }, 400)
  const newcomer = await expectEvent('player-joined', () => post(join, { username: ' Ada ' }))
  assert.equal(newcomer.event.player.username, 'Ada')
  await post(join, { username: 'ada' }, 409)
  await expectEvent('player-joined', () => post(join, { username: 'Grace' }))

  const start = await expectEvent('game-started', () => post('/' + room.code + '/start', {}))
  assert.equal(start.result.status, 'sector')
  assert.equal(start.event.players.filter((player) => player.role === 'impostor').length, 1)
  await post(join, { username: 'Otra persona demo' }, 409)

  const base = '/' + room.code
  const phase = () => post(base + '/phase', { nextPhase: 'voting' })
  const vote = (playerId, votedForId, status) => post(base + '/vote', { playerId, votedForId }, status)
  const [one, two, three] = start.event.players.map((player) => player.id)
  await phase()
  await vote(one, two)
  await vote(one, three, 409)
  await vote(two, three)
  const tie = await expectEvent('voting-complete', () => vote(three, one))
  assert.equal(tie.event.votedOutId, undefined)
  assert.equal(tie.event.gameFinished, false)

  await phase()
  const impostor = start.event.players.find((player) => player.role === 'impostor').id
  const [first, second] = [one, two, three].filter((id) => id !== impostor)
  await vote(first, impostor)
  await vote(impostor, first)
  const final = await expectEvent('voting-complete', () => vote(second, impostor))
  assert.equal(final.event.votedOutId, impostor)
  assert.equal(final.event.result, 'innocents')
  assert.equal(final.event.gameFinished, true)
  console.log('Demo verificada: sala, incorporación, inicio, empate y resultado final por Socket.IO.')
} finally {
  socket.disconnect()
}
