// src/business/services/config-service.js
// 业务层服务：读取主角/敌人 CSV 并标注化数据；不访问渲染/引擎，仅做数据提供与结构。
import { loadCsv } from '../../core/csv.js'

const PLAYER_CSV_URL = './config/主角配置表.csv'
const ENEMY_CSV_URL = './config/敌人配置表.csv'

/** 灏嗗€艰浆 number锛涚┖/闈炴硶杩斿洖榛樿鍊?*/
function num(v, fallback = 0) {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

/**
 * 璇诲彇涓昏閰嶇疆锛堜粎鍙栫涓€鏉′负鈥滃綋鍓嶄富瑙掆€濓紝鍚庣画鍙墿灞曟寜 id 閫夋嫨锛? * - 婧愯〃锛氱1琛屼腑鏂囪〃澶达紱绗?琛岃嫳鏂囬敭锛涚3琛岃捣涓烘暟鎹? * - 缂栫爜锛欸BK
 * - 缂虹渷锛歨p=100, attack=1, attackInterval=1, attackRange=0, x=0, y=0
 * @returns {Promise<{ id:string, name:string, defaultAnim:string, spineJson:string, x:number, y:number, hp:number, attack:number, attackInterval:number, attackRange:number, shootBone:string, arrowId:string }>}
 */
export async function loadPlayerConfig() {
  const rows = await loadCsv(PLAYER_CSV_URL, 'gbk')
  const r = rows[0] || /** @type {any} */ ({})
  return {
    id: String(r.id || ''),
    name: String(r.name || ''),
    defaultAnim: String(r.defaultAnim || r.defaultanim || 'idle'),
    spineJson: String(r.spineJson || r.spinejson || ''),
    x: num(r.x, 0),
    y: num(r.y, 0),
    hp: num(r.hp, 100),
    attack: num(r.attack, 1),
    attackInterval: num(r.attackInterval || r.atkinterval, 1),
    attackRange: num(r.attackRange || r.atkrange, 0),
    shootBone: String(r.shootBone || r.shootbone || ''),
    arrowId: String(r.arrowId || r.arrowid || ''),
  }
}

/**
 * 璇诲彇鏁屼汉閰嶇疆鍒楄〃
 * - 婧愯〃锛氱1琛屼腑鏂囪〃澶达紱绗?琛岃嫳鏂囬敭锛涚3琛岃捣涓烘暟鎹? * - 缂栫爜锛欸BK
 * - 缂虹渷锛歨ealth=10, walkspeed=0, dmg=1, attackCD=1, attackRange=0
 * @returns {Promise<Array<{ id:string, name:string, spineJson:string, health:number, walkspeed:number, dmg:number, attackCD:number, attackRange:number, hitBone:string }>>}
 */
export async function loadEnemiesConfig() {
  const rows = await loadCsv(ENEMY_CSV_URL, 'gbk')
  return rows.map(r => ({
    id: String(r.id || ''),
    name: String(r.name || ''),
    spineJson: String(r.spineJson || r.spinejson || ''),
    health: num(r.health, 10),
    walkspeed: num(r.walkspeed || r.walkSpeed, 0),
    dmg: num(r.dmg, 1),
    attackCD: num(r.attackCD || r.attackcd || r.attackCd, 1),
    attackRange: num(r.attackRange || r.atkrange, 0),
    hitBone: String(r.hitBone || r.hitbone || ''),
  }))
}

/* 鎵嬪姩楠岃瘉娓呭崟
1) 鍦ㄦ祻瑙堝櫒鎺у埗鍙拌繍琛岋細
   loadPlayerConfig().then(console.log); loadEnemiesConfig().then(console.log)
   鏈熸湜锛歠etch 鎴愬姛锛岃繑鍥炲璞?鏁扮粍銆?2) 妫€鏌ョ浜岃浣滀负 header 鏄惁姝ｇ‘鏄犲皠瀛楁锛涚涓夎璧蜂负鏁版嵁銆?3) 楠岃瘉绫诲瀷锛氭暟鍊煎瓧娈靛潎涓?number锛涚己澶辨暟鍊煎瓧娈垫寜缂虹渷濉厖锛坔p=100, dmg=1 绛夛級銆?*/




