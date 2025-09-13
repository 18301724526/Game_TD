// src/business/level-id-source.js
// 单一职责：读取/写入关卡 ID 的来源（URL 参数 / localStorage / 配置表）
import { getDefaultLevelId } from '../integration/default-level.js'

/**
 * 获取关卡 ID：优先 URL ?level=，其次 localStorage('levelId')，默认 '1'
 * @returns {string}
 */
export async function getLevelId() {
  try {
    const url = new URL(window.location.href)
    const fromQuery = url.searchParams.get('level')
    if (fromQuery) return fromQuery
  } catch {}

  try {
    const stored = window.localStorage.getItem('levelId')
    if (stored) return stored
  } catch {}

  // 无硬编码回退：从配置表读取默认关卡 ID
  return await getDefaultLevelId()
}

/**
 * 设置关卡 ID 到 localStorage
 * @param {string|number} id
 */
export function setLevelId(id) {
  try {
    window.localStorage.setItem('levelId', String(id))
  } catch {}
}
