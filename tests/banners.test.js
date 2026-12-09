import test from 'node:test'
import assert from 'node:assert/strict'
import { UPCOMING_BANNERS, plannableBanners } from '../src/data/banners.js'

test('every banner entry has the fields the Planner needs', () => {
  for (const b of UPCOMING_BANNERS) {
    assert.ok(b.name, 'name')
    assert.ok(['character', 'lightcone'].includes(b.banner), `${b.name} banner`)
    assert.match(b.start, /^\d{4}-\d{2}-\d{2}$/, `${b.name} start`)
    assert.match(b.end, /^\d{4}-\d{2}-\d{2}$/, `${b.name} end`)
    assert.ok(b.end >= b.start, `${b.name} ends after it starts`)
    assert.ok(['announced', 'revealed'].includes(b.status), `${b.name} status`)
  }
})

test('ended banners are hidden and the rest are sorted by start', () => {
  const list = plannableBanners(new Date('2026-12-23T12:00'))
  assert.ok(list.every((b) => b.end >= '2026-12-23'))
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].start <= list[i].start)
})
