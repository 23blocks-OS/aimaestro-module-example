/**
 * An example AI Maestro Module. AI Maestro reads aimaestro-module.json, then calls createParts(host) once at startup.
 * `host` is the host API (version 1): the only way a module reaches AI Maestro. What the parts may add is what the
 * manifest declared under "provides".
 */
import fs from 'node:fs'
import path from 'node:path'

let host = null
let started = null

export async function createParts(h) {
  host = h
  return { handleRequest, capabilities, start, stop }
}

/** What the Settings panel saved, in the module's own data folder */
function saved() {
  try { return JSON.parse(fs.readFileSync(path.join(host.dataDir(), 'settings.json'), 'utf8')) } catch { return {} }
}
const greetingNow = async () => saved().greeting || (await host.secrets.get('HELLO_GREETING').catch(() => null)) || 'Hello'

/** settings: a page of this module, shown in a frame in Settings → Modules (it gets ?theme=dark) */
function settingsPage(greeting) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  return `<!DOCTYPE html><meta charset="utf-8"><title>Hello settings</title>
<style>body{font:14px system-ui;background:#030712;color:#e5e7eb;margin:16px}input{background:#111827;color:#e5e7eb;border:1px solid #374151;border-radius:4px;padding:6px}button{background:#2563eb;color:#fff;border:0;border-radius:4px;padding:6px 10px}</style>
<form method="post"><label>Greeting <input name="greeting" value="${esc(greeting)}" maxlength="60"></label> <button>Save</button></form>`
}

/** routes: requests under /api/hello/ come here first; return false for a path that is not yours */
async function handleRequest(req, res, pathname) {
  if (pathname === '/api/hello/settings') {
    if (req.method === 'POST') {
      let body = ''
      for await (const chunk of req) { body += chunk; if (body.length > 4096) break }
      const greeting = new URLSearchParams(body).get('greeting')?.trim().slice(0, 60)
      fs.writeFileSync(path.join(host.dataDir(), 'settings.json'), JSON.stringify({ greeting: greeting || undefined }))
    }
    if (req.method !== 'GET' && req.method !== 'POST') return false
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(settingsPage(await greetingNow()))
    return true
  }
  if (pathname !== '/api/hello/agents' || req.method !== 'GET') return false
  const greeting = await greetingNow()
  const agents = host.agents.list().filter(a => !a.deletedAt)
  const body = { greeting, host: host.hosts.selfId(), agents: agents.map(a => a.label || a.name), startedAt: started }
  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
  return true
}

/** capabilities: what this host can do of this module, each with a reason; shown in Settings and over the mesh */
async function capabilities() {
  return { hello: { can: true, why: (await greetingNow()) !== 'Hello' ? 'a custom greeting is set' : 'the default greeting' } }
}

/** lifecycle: start after the server listens, stop on shutdown */
async function start() {
  started = new Date().toISOString()
  host.log.info(`started; data in ${host.dataDir()}`)
}

async function stop() {
  host.log.info('stopped')
}
