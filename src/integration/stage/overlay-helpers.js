// src/integration/stage/overlay-helpers.js
// 单一职责：Overlay 根管理与舞台坐标 <-> DOM 坐标换算

export function createOverlayHelpers(canvas, mountEl) {
  /** @type {HTMLElement|null} */
  let overlayRoot = null
  let _canvasRectDirty = true
  /** @type {{ rect: DOMRect, scaleX: number, scaleY: number, overlayRect: DOMRect }|null} */
  let _cachedCanvasRect = null

  function ensureOverlayRoot() {
    if (overlayRoot && overlayRoot.parentNode === mountEl) return overlayRoot
    const el = document.createElement('div')
    el.setAttribute('data-role', 'overlay-root')
    el.style.position = 'absolute'
    el.style.left = '0px'
    el.style.top = '0px'
    el.style.right = '0px'
    el.style.bottom = '0px'
    el.style.pointerEvents = 'none'
    el.style.zIndex = '1'
    mountEl.appendChild(el)
    overlayRoot = el
    return overlayRoot
  }

  function markCanvasRectDirty() { _canvasRectDirty = true }

  function getCanvasRect() {
    if (_canvasRectDirty || !_cachedCanvasRect) {
      const rCanvas = canvas.getBoundingClientRect()
      const rOverlay = (ensureOverlayRoot(), overlayRoot).getBoundingClientRect()
      const scaleX = rCanvas.width / canvas.width
      const scaleY = rCanvas.height / canvas.height
      _cachedCanvasRect = { rect: rCanvas, scaleX: scaleX || 1, scaleY: scaleY || 1, overlayRect: rOverlay }
      _canvasRectDirty = false
    }
    return _cachedCanvasRect
  }

  function viewToCssTopLeft(x, y) {
    const p = (typeof x === 'object' && x) ? x : { x: Number(x) || 0, y: Number(y) || 0 }
    const { rect: rc, scaleX, scaleY, overlayRect } = getCanvasRect()
    const left = (rc.left - overlayRect.left) + p.x * scaleX
    const top = (rc.top - overlayRect.top) + (rc.height - p.y * scaleY)
    return { left, top }
  }

  return { ensureOverlayRoot, getCanvasRect, viewToCssTopLeft, markCanvasRectDirty }
}

