// 单一职责：加载并解析 CSV 文本为对象数组
// 限定：仅负责数据读取与格式解析，不包含业务逻辑或路径约定

/**
 * 加载并解析 CSV（支持中文列名、引号与换行），返回对象数组。
 * 注意：运行环境需为浏览器或支持 fetch 与 TextDecoder 的环境。
 * @param {string} url 相对或绝对资源路径（无魔法路径，调用方显式传入）
 * @param {string} [encoding='utf-8'] 文本编码（默认 UTF-8）
 * @returns {Promise<Record<string, string>[]>}
 */
export async function loadCsv(url, encoding = undefined) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load CSV: ${res.status} ${res.statusText}`)

  const buf = await res.arrayBuffer()

  let text
  if (encoding) {
    // 显式编码：直接解码
    text = decodeWith(encoding, buf)
  } else {
    // 自动识别：比较替换符数量（\uFFFD），择优 utf-8 / gbk / gb18030
    const candidates = tryDecodings(buf, ['utf-8', 'gbk', 'gb18030'])
    candidates.sort((a, b) => a.replacements - b.replacements)
    text = candidates[0] ? candidates[0].text : ''
  }

  // 若返回的是 HTML（常见于路径错误/404），抛出更清晰的错误
  if (looksLikeHtml(text)) {
    const head = String(text).slice(0, 120).replace(/\s+/g, ' ')
    throw new Error(`CSV fetch returned HTML (likely wrong URL or 404): url=${url} head=${head}`)
  }
  return parseCsv(text)
}

/**
 * 加载并解析 CSV 为键值对（两列表结构：第一列为键，第二列为值）
 * - 适用于“配置表”一行一个配置项的场景（如 游戏配置表）
 * - 自动编码识别同上
 * @param {string} url
 * @param {string} [encoding]
 * @returns {Promise<Record<string, string>>}
 */
export async function loadCsvKeyValue(url, encoding = undefined) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load CSV: ${res.status} ${res.statusText}`)

  const buf = await res.arrayBuffer()

  let text
  if (encoding) {
    text = decodeWith(encoding, buf)
  } else {
    const candidates = tryDecodings(buf, ['utf-8', 'gbk', 'gb18030'])
    candidates.sort((a, b) => a.replacements - b.replacements)
    text = candidates[0] ? candidates[0].text : ''
  }

  if (looksLikeHtml(text)) {
    const head = String(text).slice(0, 120).replace(/\s+/g, ' ')
    throw new Error(`CSV fetch returned HTML (likely wrong URL or 404): url=${url} head=${head}`)
  }
  return parseCsvKeyValue(text)
}

function decodeWith(enc, buf) {
  try {
    const dec = new TextDecoder(enc)
    return dec.decode(buf)
  } catch (e) {
    if (enc.toLowerCase() === 'gbk') {
      try {
        const dec = new TextDecoder('gb18030')
        return dec.decode(buf)
      } catch {}
    }
    throw e
  }
}

function tryDecodings(buf, encodings) {
  const out = []
  for (const enc of encodings) {
    try {
      const text = decodeWith(enc, buf)
      const replacements = countReplacementChars(text)
      out.push({ enc, text, replacements })
    } catch {}
  }
  return out
}

function countReplacementChars(text) {
  let count = 0
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 0xfffd) count++
  }
  return count
}

/**
 * 基于 XLSX.read 的 CSV 解析（更鲁棒，避免手写 split）：
 * - 使用第一张工作表
 * - 保留空单元（defval: ''）
 * - 默认读取首行作为表头
 * 依赖：全局对象 XLSX（由 /public/runtime/xlsx.full.min.js 注入）
 * @param {string} input
 * @returns {Record<string, any>[]} rows
 */
export function parseCsv(input) {
  const XLSX = globalThis?.XLSX;
  if (!XLSX) throw new Error('XLSX global not found. Ensure xlsx.full.min.js is loaded');

  // 去除 BOM（若存在）
  let text = input
  if (text && text.charCodeAt(0) === 0xfeff) text = text.slice(1)

  const wb = XLSX.read(text, { type: 'string' })
  const sheetName = wb.SheetNames[0]
  if (!sheetName) return []
  const sheet = wb.Sheets[sheetName]
  if (!sheet) return []

  // 跳过第一行中文说明行，将第二行作为表头，第三行起为数据
  // range: 1 表示从第二行开始解析，默认行为会将该行作为表头
  const json = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: true, range: 1 })
  return /** @type {Record<string, any>[]} */ (json)
}

/**
 * 将 CSV 解析为键值对映射：每一行的第一列作为键，第二列作为值
 * 其他列（若存在）忽略；空行或空键跳过
 * @param {string} input
 * @returns {Record<string, string>}
 */
export function parseCsvKeyValue(input) {
  const XLSX = globalThis?.XLSX;
  if (!XLSX) throw new Error('XLSX global not found. Ensure xlsx.full.min.js is loaded');

  // 去除 BOM
  let text = input
  if (text && text.charCodeAt(0) === 0xfeff) text = text.slice(1)

  const wb = XLSX.read(text, { type: 'string' })
  const sheetName = wb.SheetNames[0]
  if (!sheetName) return {}
  const sheet = wb.Sheets[sheetName]
  if (!sheet) return {}

  // 使用 header:1 取得二维数组
  const rows = /** @type {any[][]} */ (XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true }))
  const out = /** @type {Record<string, string>} */ ({})
  for (const r of rows) {
    if (!Array.isArray(r) || r.length === 0) continue
    // 取第一个非空单元作为键
    const cells = r.map(v => (v == null ? '' : String(v).trim()))
    const key = cells.find(c => c.length > 0) || ''
    if (!key) continue
    // 值：紧随其后的下一个非空单元，否则空字符串
    let value = ''
    const keyIndex = cells.indexOf(key)
    for (let i = keyIndex + 1; i < cells.length; i++) {
      if (cells[i].length > 0) { value = cells[i]; break }
    }
    out[key] = value
  }
  return out
}

/**
 * 加载“纵向三列KV”CSV：第一列中文名，第二列英文key，第三列值（若只有两列则 key/value）
 * 返回：{ [key: string]: string }
 * @param {string} url
 * @param {string} [encoding]
 */
export async function loadCsvDualHeader(url, encoding = undefined) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load CSV: ${res.status} ${res.statusText}`)
  const buf = await res.arrayBuffer()

  let text
  if (encoding) {
    text = decodeWith(encoding, buf)
  } else {
    const candidates = tryDecodings(buf, ['utf-8', 'gbk', 'gb18030'])
    candidates.sort((a, b) => a.replacements - b.replacements)
    text = candidates[0] ? candidates[0].text : ''
  }

  if (looksLikeHtml(text)) {
    const head = String(text).slice(0, 120).replace(/\s+/g, ' ')
    throw new Error(`CSV fetch returned HTML (likely wrong URL or 404): url=${url} head=${head}`)
  }
  return parseCsvDualHeader(text)
}

/**
 * 解析“纵向三列KV”CSV 字符串。每行取最后两个非空单元为 [key, value]。
 * 更鲁棒：即使存在多余中文列也不受影响。
 * @param {string} input
 * @returns {Record<string, string>}
 */
export function parseCsvDualHeader(input) {
  const XLSX = globalThis?.XLSX
  if (!XLSX) throw new Error('XLSX global not found. Ensure xlsx.full.min.js is loaded')

  let text = input
  if (text && text.charCodeAt(0) === 0xfeff) text = text.slice(1)

  const wb = XLSX.read(text, { type: 'string' })
  const sheetName = wb.SheetNames[0]
  if (!sheetName) return {}
  const sheet = wb.Sheets[sheetName]
  if (!sheet) return {}

  const rows = /** @type {any[][]} */ (XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true }))
  const out = /** @type {Record<string, string>} */ ({})
  for (const r of rows) {
    if (!Array.isArray(r) || r.length === 0) continue
    const cells = r.map(v => (v == null ? '' : String(v).trim())).filter(c => c.length > 0)
    if (cells.length < 2) continue
    const key = cells[cells.length - 2]
    const value = cells[cells.length - 1]
    if (key) out[key] = value
  }
  return out
}

/* 手动验证清单（最小）
1) UTF-8 CSV（含中文表头）：能解析为对象数组，空单元为 ''。
2) GBK/GB18030 CSV：未显式传 encoding 时，可自动识别并正确解析。
3) 键值表（两列）：第一列为键、第二列为值，空键行跳过。
4) 首行中文说明 + 第二行为表头：通过 range=1 正确识别表头。
*/

function looksLikeHtml(text) {
  if (!text) return false
  const s = String(text).trim().slice(0, 256).toLowerCase()
  if (!s.startsWith('<')) return false
  const hasHtml = s.includes('<html') || s.includes('<!doctype')
  const hasTable = /<table[\\s\\S]*?>/i.test(s)
  return hasHtml && !hasTable
}
