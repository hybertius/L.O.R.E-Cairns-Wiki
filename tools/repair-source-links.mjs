#!/usr/bin/env node
// Rewrites the generated Repo Wiki's local citations into links a visitor can
// follow, and renames the source labels to the wiki's trail convention.
//
// Only markdown link syntax is touched: a bare `file://` in prose survives.
// Mermaid fences are copied verbatim.

import { readFileSync, writeFileSync } from 'node:fs'
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const args = process.argv.slice(2)
const flag = (name) => {
  const i = args.indexOf(`--${name}`)
  if (i === -1 || i + 1 >= args.length) {
    console.error(`missing --${name}`)
    process.exit(2)
  }
  return args[i + 1]
}

const root = flag('dir')
const repo = flag('repo')
const branch = flag('branch')
const namesFile = flag('names')

const names = JSON.parse(readFileSync(namesFile, 'utf8'))
// Paths the generator got wrong, mapped to where the file actually is.
const aliases = names.aliases ?? {}
const friendly = names.names ?? {}

const markdownFiles = (dir) =>
  readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    return statSync(full).isDirectory() ? markdownFiles(full) : full.endsWith('.md') ? [full] : null
  }).filter(Boolean)

// `docs/A%20few.md` and `src/scripts\app.js` both have to land on one key.
const normalizePath = (raw) => {
  const slashed = raw.replaceAll('\\', '/')
  const decoded = slashed.replace(/%([0-9A-Fa-f]{2})/g, (_, h) =>
    String.fromCharCode(Number.parseInt(h, 16))
  )
  return aliases[decoded] ?? aliases[slashed] ?? decoded
}

const encodePath = (path) =>
  path.split('/').map(encodeURIComponent).join('/')

// The generator sometimes emits `#L105-115`, which GitHub does not read as a
// range; the second line number needs its own `L`.
const normalizeAnchor = (anchor) =>
  anchor ? anchor.replace(/^#L(\d+)-(\d+)$/, '#L$1-L$2') : ''

const blobUrl = (path, anchor) => {
  const base = `https://github.com/${repo}/blob/${branch}/${encodePath(path)}`
  return anchor ? `${base}${normalizeAnchor(anchor)}` : base
}

const stats = {
  citeBlocks: 0,
  referencedLabels: 0,
  sectionBlocks: 0,
  diagramBlocks: 0,
  citeLinks: 0,
  links: 0,
  unknownNames: new Set()
}

const linkPattern = /\[([^\]]*)\]\(file:\/\/([^)\s#]*)(#[^)\s]*)?\)/g

const rewriteLinks = (line) =>
  line.replace(linkPattern, (_match, _label, rawPath, anchor = '') => {
    const path = normalizePath(rawPath)
    if (!friendly[path]) stats.unknownNames.add(path)
    const text = friendly[path] ?? path
    stats.links += 1
    return `[${text} → View the repository source](${blobUrl(path, anchor)})`
  })

const transform = (source) => {
  const lines = source.split('\n')
  const out = []
  let inCite = false
  let inFence = false

  for (const line of lines) {
    if (/^```/.test(line)) {
      inFence = !inFence
      out.push(line)
      continue
    }
    if (inFence) {
      out.push(line)
      continue
    }

    if (!inCite && line.trim() === '<cite>') {
      inCite = true
      stats.citeBlocks += 1
      continue
    }
    if (inCite && line.trim() === '</cite>') {
      inCite = false
      continue
    }

    if (inCite) {
      if (/^\*\*Referenced Files in This Document\s*\*\*$/.test(line)) {
        out.push('**Referenced Files in This Document**')
        stats.referencedLabels += 1
        continue
      }
      const item = line.match(/^(\s*)- \[[^\]]*\]\(file:\/\/([^)\s]*)\)\s*$/)
      if (item) {
        out.push(`${item[1]}- ${normalizePath(item[2])}`)
        stats.citeLinks += 1
        continue
      }
      out.push(line)
      continue
    }

    if (/^\*\*Section sources\s*\*\*$/.test(line)) {
      out.push('**Related Trails**', '', '*(Section Sources)*', '')
      stats.sectionBlocks += 1
      continue
    }
    if (/^\*\*Diagram sources\s*\*\*$/.test(line)) {
      out.push('**Adjacent Cairns**', '', '*(Diagram Sources)*', '')
      stats.diagramBlocks += 1
      continue
    }

    out.push(rewriteLinks(line))
  }

  return out.join('\n')
}

// Transform everything before writing anything: a missing friendly name is a
// hole in the name map, and the pages should not be half-rewritten by then.
const pending = []
for (const file of markdownFiles(root)) {
  const before = readFileSync(file, 'utf8')
  const after = transform(before)
  if (after !== before) pending.push([file, after])
}

if (stats.unknownNames.size) {
  console.log('NO FRIENDLY NAME for:')
  for (const path of [...stats.unknownNames].sort()) console.log(`  ${path}`)
  console.log('\nnothing written')
  process.exit(1)
}

for (const [file, after] of pending) writeFileSync(file, after)

console.log(`pages changed      : ${pending.length}`)
console.log(`cite blocks        : ${stats.citeBlocks}`)
console.log(`referenced labels  : ${stats.referencedLabels}`)
console.log(`cite list items    : ${stats.citeLinks}`)
console.log(`Related Trails     : ${stats.sectionBlocks}`)
console.log(`Adjacent Cairns    : ${stats.diagramBlocks}`)
console.log(`source links       : ${stats.links}`)
