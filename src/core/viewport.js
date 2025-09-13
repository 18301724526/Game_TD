// 单一职责：纯计算 16:9 视口尺寸与偏移，无副作用
// 输入：容器宽高（像素或任意同尺度数值）
// 输出：在容器中等比不变形放置 16:9 的区域 { w, h, x, y }

/**
 * 计算在给定容器内，保持 16:9 比例且不裁剪的最大尺寸与居中偏移。
 * 纯函数：不访问 DOM，不产生副作用。
 * @param {number} containerW
 * @param {number} containerH
 * @returns {{w:number,h:number,x:number,y:number}}
 */
export function measure16x9(containerW, containerH) {
  if (!isFinite(containerW) || !isFinite(containerH) || containerW < 0 || containerH < 0) {
    return { w: 0, h: 0, x: 0, y: 0 }
  }

  const TARGET = 16 / 9
  const containerAspect = containerW === 0 || containerH === 0 ? TARGET : containerW / containerH

  let w, h
  if (containerAspect >= TARGET) {
    // 容器更宽：以高为基准
    h = containerH
    w = Math.round(h * TARGET)
  } else {
    // 容器更窄：以宽为基准
    w = containerW
    h = Math.round(w / TARGET)
  }

  const x = Math.floor((containerW - w) / 2)
  const y = Math.floor((containerH - h) / 2)

  return { w, h, x, y }
}

