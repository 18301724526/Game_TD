// src/integration/scale-to-viewport.js
// 适配层不再直接访问 spine.*，转调 render/spine/utils
import { scaleSkeletonToViewport as _scale } from '../render/spine/utils.js'

export function scaleSkeletonToViewport(skeleton, viewportW, viewportH, options) {
  return _scale(skeleton, viewportW, viewportH, options)
}
