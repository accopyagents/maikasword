import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRoom, join, act, tick, view, leave } from './room.mjs'

const A = 'ce60d369-5283-43fe-b8a0-befc12a116ee'
const B = '7d573196-2744-4bcb-92aa-171bf16499d1'
const now = 1800000000000
const fresh = () => ({revision: 0, extractions: 0, bag: [], eq: null, vault: []})
const player = (r, user) => r.world.players[r.users[user]]
const send = (r, user, a, i = 0) => act(r, user, {a, i, turn: r.world.turn})

function pair(tile = 37) {
  const r = createRoom()
  const a = join(r, A, fresh())
  const b = join(r, B, fresh())
  assert.ok(a < 0 && b < 0 && a !== b)
  // Keep this tile clear of randomly spawning mobs during a duel.
  r.world.tiles[tile].next = now + 60000
  player(r, A).k = player(r, B).k = tile
  return r
}

test('a shared tile exposes targets without private gear, logs or account IDs', () => {
  const r = pair()
  const b = player(r, B)
  b.eq[6] = 6
  b.vault = [10]
  b.bag = [4]
  b.log = ['private note']
  r.world.tiles[37].loot.push({bag: [5, 8], end: now + 300000})
  send(r, B, 'hit', r.users[A])
  const wire = JSON.stringify(view(r, A, 3210))
  const {world, id, left} = JSON.parse(wire)
  assert.equal(id, r.users[A])
  assert.equal(left, 3210)
  assert.deepEqual(world.players[id].vault, [])
  assert.deepEqual(world.tiles[37].loot[0].bag, [null, null])
  const other = world.players[b.id]
  assert.equal(other.k, 37)
  assert.equal(other.dex, 10)
  for (const field of ['vault', 'bag', 'log', 'eq', 'q', 'revision', 'extractions']) {
    assert.ok(!(field in other), field)
  }
  for (const secret of [A, B, 'private note']) assert.ok(!wire.includes(secret))
  assert.deepEqual(view(r, B).world.players[b.id].vault, [10])
})

test('only current-turn intents apply, scoped to the authenticated user', () => {
  const r = pair(36)
  const turn = r.world.turn
  const a = player(r, A)
  const b = player(r, B)
  b.vault = [5]
  assert.equal(send(r, A, 'reset'), false)
  assert.equal(send(r, A, 'award', 8), false)
  assert.equal(send(r, A, 'move', 37.5), false)
  assert.equal(act(r, A, {a: 'move', i: 37, turn: turn + 1}), false)
  act(r, A, {a: 'take', i: 0, turn, id: b.id, user: B, vault: [9], h: 999})
  assert.deepEqual(b.vault, [5])
  assert.deepEqual(a.bag, [])
  assert.equal(a.h, 50)
  send(r, A, 'move', 40)
  send(r, B, 'hit', a.id)
  tick(r, now)
  assert.equal(player(r, A).k, 36)
  assert.equal(player(r, A).h, 50)
  assert.equal(r.world.turn, turn + 1)
  assert.equal(act(r, B, {a: 'take', i: 0, turn}), false)
  assert.deepEqual(player(r, B).vault, [5])
})

test('target choice survives reconnect and a repeated intent still hits only once', () => {
  let r = pair()
  const a = player(r, A)
  const b = player(r, B)
  const t = r.world.tiles[a.k]
  t.last = now
  t.m.push({id: ++r.world.id, name: 'Slime', h: 9, max: 9, d: 3, stun: 1})
  assert.equal(send(r, A, 'hit', b.id), true)
  send(r, A, 'hit', b.id)
  // Rehydrate the stored world before resolving the queued action.
  r = structuredClone(r)
  assert.equal(join(r, A, fresh()), a.id)
  assert.equal(Object.keys(r.world.players).length, 2)
  tick(r, now)
  assert.equal(player(r, B).h, 46)
  assert.equal(r.world.tiles[a.k].m[0].h, 9)
  send(r, A, 'hit', t.m[0].id)
  tick(r, now + 5000)
  assert.equal(r.world.tiles[a.k].m[0].h, 4)
  assert.equal(player(r, B).h, 46)
})

test('initiative resolves a contested drop once, even on replay', () => {
  const r = pair()
  player(r, B).eq[6] = 6
  r.world.tiles[37].loot.push({bag: [7], body: false, end: now + 300000})
  for (const time of [now, now + 5000]) {
    send(r, A, 'loot')
    send(r, B, 'loot')
    tick(r, time)
  }
  assert.deepEqual(player(r, A).bag, [])
  assert.deepEqual(player(r, B).bag, [7])
  assert.equal(r.world.tiles[37].loot.length, 0)
})

test('death drops carried items only, and a new run keeps the vault', () => {
  const r = pair()
  const b = player(r, B)
  b.h = 4
  b.bag = [1]
  b.eq[0] = 0
  b.vault = [10]
  player(r, A).eq[6] = 6
  send(r, B, 'hit', r.users[A])
  send(r, A, 'hit', b.id)
  tick(r, now)
  assert.equal(player(r, A).h, 50)
  assert.equal(player(r, B).h, 0)
  assert.deepEqual(r.world.tiles[37].loot[0].bag, [1, 0])
  const death = r.pending[B]
  assert.equal(death.h, 0)
  assert.deepEqual(death.bag, [])
  assert.equal(send(r, B, 'reset'), true)
  assert.ok(r.pending[B].revision > death.revision)
  assert.equal(player(r, B).k, 36)
  assert.deepEqual(player(r, B).bag, [])
  assert.deepEqual(player(r, B).vault, [10])
})

test('a disconnect resolves the final turn, then rejects further input until rejoin', () => {
  const r = pair()
  const target = r.users[B]
  send(r, A, 'hit', target)
  leave(r, B)
  assert.equal(send(r, B, 'parry', r.users[A]), false)
  tick(r, now)
  assert.equal(view(r, B), null)
  assert.equal(r.pending[B].h, 46)
  assert.equal(r.world.players[target], undefined)
  assert.equal(send(r, B, 'run'), false)
  join(r, B, fresh())
  assert.equal(player(r, B).h, 46)
  tick(r, now + 5000)
  assert.equal(player(r, B).h, 46)
})

test('extraction is durable across disconnect and stale database reads', () => {
  const r = pair(20)
  const a = player(r, A)
  a.bag = [0]
  a.eq[3] = 3
  a.vault = [2]
  send(r, A, 'bank')
  tick(r, now)
  const saved = player(r, A)
  assert.equal(saved.k, 36)
  assert.deepEqual(saved.vault, [2, 0, 3])
  assert.equal(saved.extractions, 1)
  leave(r, A)
  tick(r, now + 5000)
  assert.ok(r.pending[A].revision > 0)
  const cold = createRoom()
  join(cold, A, structuredClone(r.pending[A]))
  join(r, A, fresh())
  for (const restored of [r, cold]) {
    assert.deepEqual(player(restored, A).vault, [2, 0, 3])
    assert.deepEqual(player(restored, A).bag, [])
    assert.equal(player(restored, A).extractions, 1)
    assert.ok(player(restored, A).eq.every(item => item === null))
  }
})
