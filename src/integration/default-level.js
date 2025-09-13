// src/integration/default-level.js
// 单一职责：从游戏配置表读取默认关卡ID（无渲染依赖）
import { loadCsvKeyValue } from '../core/csv.js'

/**
 * 读取 ./config/游戏配置表.csv 的“默认关卡ID”（使用相对路径，无魔法路径）
 * 约定：第一行为表头，第三行起为数据（参见 csv.js 的 range 处理）
 * 允许列名：中文“默认关卡ID”或英文“defaultLevelId”
 * @returns {Promise<string>}
 */
export async function getDefaultLevelId() {
  // 从游戏配置表读取默认关卡ID（支持中文/英文键名）
  const kv = await loadCsvKeyValue('./config/游戏配置表.csv')
  const val = kv['默认关卡ID'] ?? kv['defaultLevelId']
  if (!val) throw new Error('未在游戏配置表中找到 默认关卡ID')
  return String(val)
}




