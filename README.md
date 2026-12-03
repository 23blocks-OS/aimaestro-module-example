# AI Maestro Module: example

An example [AI Maestro](https://github.com/23blocks-OS/ai-maestro) Module. Copy it to start your own.

A **module** adds a feature to AI Maestro itself, without changing AI Maestro's code. Meetings, the Jarvis cerebellum
and company brains are modules. The contract is in AI Maestro's
[`docs/SPEC-MODULES.md`](https://github.com/23blocks-OS/ai-maestro/blob/main/docs/SPEC-MODULES.md).

## What is in it

| File | What it does |
|---|---|
| `aimaestro-module.json` | The manifest. AI Maestro reads it before it runs any code. |
| `index.mjs` | `createParts(host)`: one route (`GET /api/hello/agents`), one capability (`hello`), a Settings panel (`/api/hello/settings`, kept in `host.dataDir()`), a start and a stop. |
| `tests/module.test.mjs` | Tests against AI Maestro's fake host (`module-kit/fake-host.mjs`). |

## The three rules

1. **Declare it.** What the module adds goes under `provides` in the manifest: `routes`, `lifecycle`, `deviceKeys`,
   `agentTypeParts`, `capabilities`, `services`. AI Maestro uses only what is declared, and refuses two modules that
   claim the same route or capability. A Settings panel (`settings`) is one of your own pages: Settings → Modules shows
   it in a frame.
2. **Use only `host`.** `createParts(host)` gets the host API: agents, hosts, lines in an agent's chat, voice, canvas,
   memory, secrets (only names you declared), capabilities, mesh feeds, other modules' services, a log and a data
   folder. Never import AI Maestro's files: they change, and `host` does not.
3. **Fail alone.** If `createParts` throws or takes longer than 30 seconds, AI Maestro runs without your module and
   shows why in Settings, Modules and in the doctor.

## Try it

```bash
aimaestro-agent.sh module add https://github.com/23blocks-OS/aimaestro-module-example
pm2 restart ai-maestro
curl localhost:23000/api/hello/agents
```

Or clone it into `~/.aimaestro/modules/hello` and restart AI Maestro. `aimaestro-agent.sh module list` shows it.

## Test it

```bash
AIMAESTRO_DIR=~/ai-maestro npm test
```

`AIMAESTRO_DIR` is an AI Maestro checkout (0.107.50 or later): the tests use its fake host and its manifest check.

## Trust

A module runs inside the AI Maestro server with the server's rights. The person who runs the host chooses what to
install, as with any program on their computer. Add only modules you trust.

## Licence

MIT
