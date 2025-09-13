// src/integration/place-at-center.js
// 适配层不再直接访问 spine.*，转调 render/spine/utils
import { centerSkeleton as _center } from '../render/spine/utils.js'

export function centerSkeleton(skeleton, viewportW, viewportH) {
  return _center(skeleton, viewportW, viewportH)
}
