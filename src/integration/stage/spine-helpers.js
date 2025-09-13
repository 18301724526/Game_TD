// src/integration/stage/spine-helpers.js
// 单一职责：与 Spine 资源/atlas 相关的纯工具

export function deriveAtlasUrl(from) {
  const s = String(from).trim()
  const q = s.indexOf('?')
  const h = s.indexOf('#')
  const cut = [q, h].filter(i => i >= 0)
  const end = cut.length ? Math.min.apply(null, cut) : -1
  const base = end >= 0 ? s.slice(0, end) : s
  if (/\.json$/i.test(base)) return base.replace(/\.json$/i, '.atlas')
  return base + '.atlas'
}

export function deriveAtlasCandidates(from) {
  const base = deriveAtlasUrl(from)
  const list = [base]
  if (!/\.atlas$/i.test(base)) list.push(base.replace(/\.json$/i, '.atlas'))
  list.push(base.replace(/\.atlas$/i, '.atlas.txt'))
  const seen = new Set()
  const out = []
  for (const p of list) { const k = p.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(p) } }
  return out
}

export function detectAlphaModeFromAtlas(atlas) {
  try {
    const pages = atlas && atlas.pages
    if (!Array.isArray(pages)) return undefined
    const hasTrue = pages.some(p => p && p.pma === true)
    if (hasTrue) return 'premultiplied'
    const hasFalse = pages.some(p => p && p.pma === false)
    if (hasFalse) return 'straight'
    return undefined
  } catch { return undefined }
}

