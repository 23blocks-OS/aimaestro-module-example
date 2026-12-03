/**
 * An example AI Maestro Module. AI Maestro reads aimaestro-module.json, then calls createParts(host) once at startup.
 * `host` is the host API (version 1): the only way a module reaches AI Maestro. What the parts may add is what the
 * manifest declared under "provides".
 */
let host = null
let started = null

export async function createParts(h) {
  host = h
  return { handleRequest, capabilities, start, stop }
}

/** routes: requests under /api/hello/ come here first; return false for a path that is not yours */
async function handleRequest(req, res, pathname) {
  if (pathname !== '/api/hello/agents' || req.method !== 'GET') return false
  const greeting = (await host.secrets.get('HELLO_GREETING').catch(() => null)) || 'Hello'
  const agents = host.agents.list().filter(a => !a.deletedAt)
  const body = { greeting, host: host.hosts.selfId(), agents: agents.map(a => a.label || a.name), startedAt: started }
  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
  return true
}

/** capabilities: what this host can do of this module, each with a reason; shown in Settings and over the mesh */
async function capabilities() {
  const greeting = await host.secrets.get('HELLO_GREETING').catch(() => null)
  return { hello: { can: true, why: greeting ? 'a custom greeting is set' : 'the default greeting' } }
}

/** lifecycle: start after the server listens, stop on shutdown */
async function start() {
  started = new Date().toISOString()
  host.log.info(`started; data in ${host.dataDir()}`)
}

async function stop() {
  host.log.info('stopped')
}
