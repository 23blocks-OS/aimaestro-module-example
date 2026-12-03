// Run: AIMAESTRO_DIR=<an AI Maestro checkout, 0.107.50 or later> node --test tests/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createParts } from '../index.mjs'

const dir = process.env.AIMAESTRO_DIR
if (!dir) throw new Error('set AIMAESTRO_DIR to an AI Maestro checkout')
const { fakeHost } = await import(pathToFileURL(path.join(dir, 'module-kit', 'fake-host.mjs')).href)
const { checkManifest } = await import(pathToFileURL(path.join(dir, 'lib', 'modules.mjs')).href)

test('the manifest passes AI Maestro\'s own check', () => {
  const m = JSON.parse(fs.readFileSync(new URL('../aimaestro-module.json', import.meta.url), 'utf8'))
  assert.deepEqual(checkManifest(m, 'hello'), [])
})

test('the route answers with the host\'s agents and the greeting from the vault', async () => {
  const host = fakeHost({ name: 'hello', agents: [{ id: 'a1', name: 'dev', label: 'Dev' }], secrets: { HELLO_GREETING: 'Hola' } })
  const parts = await createParts(host)
  await parts.start()
  let status, body
  const res = { writeHead: (s) => { status = s }, end: (b) => { body = JSON.parse(b) } }
  assert.equal(await parts.handleRequest({ method: 'GET' }, res, '/api/hello/agents'), true)
  assert.equal(status, 200)
  assert.deepEqual(body.agents, ['Dev'])
  assert.equal(body.greeting, 'Hola')
  assert.equal(await parts.handleRequest({ method: 'GET' }, res, '/api/hello/other'), false)
})

test('it reports its capability with a reason', async () => {
  const parts = await createParts(fakeHost({ name: 'hello' }))
  assert.deepEqual(await parts.capabilities(), { hello: { can: true, why: 'the default greeting' } })
})

test('its Settings panel saves a greeting that the route then uses', async () => {
  const host = fakeHost({ name: 'hello' })
  const parts = await createParts(host)
  let html = ''
  const res = { writeHead() {}, end: (b) => { html = String(b) } }
  const post = Object.assign([Buffer.from('greeting=Buenas')], { method: 'POST' })
  assert.equal(await parts.handleRequest(post, res, '/api/hello/settings'), true)
  assert.match(html, /value="Buenas"/)
  let body
  await parts.handleRequest({ method: 'GET' }, { writeHead() {}, end: (b) => { body = JSON.parse(b) } }, '/api/hello/agents')
  assert.equal(body.greeting, 'Buenas')
  assert.deepEqual(await parts.capabilities(), { hello: { can: true, why: 'a custom greeting is set' } })
})
