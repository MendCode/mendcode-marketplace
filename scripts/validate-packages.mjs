import { createHash } from "node:crypto"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"

const root = process.cwd()
const indexPath = path.join(root, ".mendcode", "marketplace", "index.json")
const index = JSON.parse(readFileSync(indexPath, "utf8"))
const blockedSegments = new Set(["auth", "runs", "cache", "generated", "node_modules"])
const blockedExtensions = /\.(exe|dll|dylib|so|node|wasm|jar|class|zip|tar|tgz|gz|7z|rar|pem|key|p12|pfx)$/i
const allowedRootFiles = new Set(["mend-package.json"])

function fail(message) {
  console.error(message)
  process.exitCode = 1
}

function walk(dir) {
  const out = []
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out.sort()
}

function posix(value) {
  return value.split(path.sep).join("/")
}

function isApplyAllowed(rel) {
  const normalized = posix(rel)
  if (allowedRootFiles.has(normalized)) return true
  const parts = normalized.split("/")
  if (parts[0] !== ".mendcode") return false
  if (blockedSegments.has(parts[1] || "")) return false
  if (normalized.includes("/.env") || normalized.startsWith(".env")) return false
  if ([".mendcode/mendcode.json", ".mendcode/models.yaml", ".mendcode/package.json", ".mendcode/prompt-mode.json", ".mendcode/runtime-pack.json"].includes(normalized)) return true
  if (/^\.mendcode\/focus\/[^/]+\.ya?ml$/.test(normalized)) return true
  if (/^\.mendcode\/commands\/.+\.md$/.test(normalized)) return true
  if (/^\.mendcode\/agents\/.+\.md$/.test(normalized)) return true
  if (/^\.mendcode\/modes\/.+\.md$/.test(normalized)) return true
  if (/^\.mendcode\/skills\/.+\/SKILL\.md$/.test(normalized)) return true
  if (/^\.mendcode\/plugins\/.+\.(ts|js)$/.test(normalized)) return true
  if (/^\.mendcode\/tools\/.+\.(ts|js)$/.test(normalized)) return true
  if (/^\.mendcode\/pages\/.+$/.test(normalized)) return true
  if (/^\.mendcode\/prompts\/.+\.md$/.test(normalized)) return true
  if (/^\.mendcode\/mcp\/.+\.jsonc?$/.test(normalized)) return true
  if (/^\.mendcode\/(widgets|components|scripts)\/.+$/.test(normalized)) return true
  if (/^\.mendcode\/context\/(project|summary)\.md$/.test(normalized)) return true
  if (normalized === ".mendcode/context/refresh.json") return true
  if (normalized === ".mendcode/tui/profile.json") return true
  if (normalized === ".mendcode/worktree/policy.yaml") return true
  if (/^\.mendcode\/imports\/.+\.json$/.test(normalized)) return true
  return false
}

function digestPackage(packageDir) {
  const sourceMend = path.join(packageDir, ".mendcode")
  const files = (existsSync(sourceMend) ? walk(sourceMend) : walk(packageDir))
    .map((file) => ({ file, rel: posix(path.relative(packageDir, file)) }))
    .filter((item) => isApplyAllowed(item.rel))
  const hash = createHash("sha256")
  for (const item of files.sort((a, b) => a.rel.localeCompare(b.rel))) {
    const body = readFileSync(item.file)
    hash.update(item.rel)
    hash.update("\0")
    hash.update(createHash("sha256").update(body).digest("hex"))
    hash.update("\0")
  }
  return { algorithm: "sha256", value: hash.digest("hex"), files: files.map((item) => item.rel) }
}

if (index.version !== 0 || !Array.isArray(index.packs)) fail("Marketplace index must have version 0 and packs[]")

const indexed = new Set(index.packs.map((pack) => pack.id))
const packageDirs = readdirSync(path.join(root, "packages"), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()
for (const id of packageDirs) {
  if (!indexed.has(id)) fail(`Package ${id} is missing from marketplace index`)
}

for (const pack of index.packs) {
  const id = pack.id
  const packageDir = path.join(root, "packages", id)
  const manifestPath = path.join(packageDir, "mend-package.json")
  if (!existsSync(manifestPath)) {
    fail(`Package ${id} is missing mend-package.json`)
    continue
  }
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"))
  if (manifest.version !== 0) fail(`Package ${id} manifest version must be 0`)
  if (manifest.id !== id) fail(`Package ${id} manifest id mismatch`)
  if (pack.source?.url !== `packages/${id}`) fail(`Package ${id} index source.url must be packages/${id}`)
  const digest = digestPackage(packageDir)
  if (pack.digest?.value !== digest.value) fail(`Package ${id} digest mismatch: expected ${digest.value}, got ${pack.digest?.value}`)
  for (const file of walk(packageDir)) {
    const rel = posix(path.relative(packageDir, file))
    const repoRel = posix(path.relative(root, file))
    if (!isApplyAllowed(rel)) fail(`Package ${id} has unsupported path ${rel}`)
    if (blockedExtensions.test(rel)) fail(`Package ${id} has blocked file extension ${rel}`)
    if (/(^|\/)\.env($|\.)/.test(rel) || /secret|credential/i.test(repoRel)) fail(`Package ${id} has blocked secret-like path ${repoRel}`)
    const body = readFileSync(file, "utf8")
    if (/-----BEGIN (RSA |EC |OPENSSH |PRIVATE )?KEY-----/.test(body)) fail(`Package ${id} contains private-key material in ${rel}`)
  }
}

if (process.exitCode) process.exit(process.exitCode)
console.log(`Validated ${index.packs.length} MendCode packages.`)
