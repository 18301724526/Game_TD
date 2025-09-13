// src/integration/default-level.js
// 鍗曚竴鑱岃矗锛氫粠娓告垙閰嶇疆琛ㄨ鍙栭粯璁ゅ叧鍗?ID锛堟棤纭紪鐮侊級
import { loadCsvKeyValue } from '../core/csv.js'

/**
 * 璇诲彇 ./config/娓告垙閰嶇疆琛?csv 鐨勯粯璁ゅ叧鍗?ID锛堢浉瀵硅矾寰勶紝鏃犵粷瀵规牴锛? * 绾﹀畾锛氱浜岃涓鸿〃澶达紝绗笁琛岃捣涓烘暟鎹紙瑙?csv.js 鐨?range 澶勭悊锛? * 鍏佽鍒楀悕锛氫腑鏂囥€愰粯璁ゅ叧鍗D銆戞垨鑻辨枃銆恉efaultLevelId銆? * @returns {Promise<string>}
 */
export async function getDefaultLevelId() {
  // 从游戏配置表读取默认关卡ID（支持中文/英文键名）
  const kv = await loadCsvKeyValue('./config/游戏配置表.csv')
  const val = kv['默认关卡ID'] ?? kv['defaultLevelId']
  if (!val) throw new Error('未在游戏配置表中找到 默认关卡ID')
  return String(val)
}




