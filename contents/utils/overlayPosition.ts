const VIEWPORT_MARGIN = 10;

interface OverlaySize {
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function getOverlayPosition(
  rect: DOMRect,
  size: OverlaySize,
  preferredOffset = 10
) {
  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - size.width - VIEWPORT_MARGIN);

  let x = clamp(rect.left, VIEWPORT_MARGIN, maxX);
  let y = rect.bottom + preferredOffset;

  if (y + size.height > window.innerHeight - VIEWPORT_MARGIN) {
    y = rect.top - size.height - preferredOffset;
  }

  y = clamp(
    y,
    VIEWPORT_MARGIN,
    Math.max(VIEWPORT_MARGIN, window.innerHeight - size.height - VIEWPORT_MARGIN)
  );

  return { x, y };
}

export interface OverlayAnchor {
  range: Range | null;
  offsetX: number;
  offsetY: number;
  initialX: number;
  initialY: number;
  initialScrollX: number;
  initialScrollY: number;
  hasInitialRect: boolean;
}

function isConnectedSelectionNode(node: Node | null): boolean {
  if (!node) {
    return false;
  }

  if (node.isConnected) {
    return true;
  }

  const root = node.getRootNode?.();
  return root instanceof ShadowRoot ? root.host.isConnected : false;
}

function isRangeConnected(range: Range | null): range is Range {
  if (!range) {
    return false;
  }

  try {
    return (
      isConnectedSelectionNode(range.startContainer) &&
      isConnectedSelectionNode(range.endContainer)
    );
  } catch {
    return false;
  }
}

export function createOverlayAnchor(
  position: { x: number; y: number },
  rect?: DOMRect | null,
  range?: Range | null
): OverlayAnchor {
  let clonedRange: Range | null = null;
  if (range) {
    try {
      clonedRange = range.cloneRange();
    } catch {
      clonedRange = null;
    }
  }

  const anchorRect =
    rect && (rect.width > 0 || rect.height > 0 || rect.left !== 0 || rect.top !== 0)
      ? rect
      : null;

  return {
    range: clonedRange,
    offsetX: anchorRect ? position.x - anchorRect.left : 0,
    offsetY: anchorRect ? position.y - anchorRect.top : 0,
    initialX: position.x,
    initialY: position.y,
    initialScrollX: typeof window !== 'undefined' ? window.scrollX : 0,
    initialScrollY: typeof window !== 'undefined' ? window.scrollY : 0,
    hasInitialRect: anchorRect !== null,
  };
}

export function resolveAnchoredPosition(anchor: OverlayAnchor): { x: number; y: number } {
  if (anchor.hasInitialRect && isRangeConnected(anchor.range)) {
    try {
      const liveRect = anchor.range.getBoundingClientRect();
      if (
        Number.isFinite(liveRect.left) &&
        Number.isFinite(liveRect.top) &&
        (liveRect.width > 0 || liveRect.height > 0)
      ) {
        return {
          x: liveRect.left + anchor.offsetX,
          y: liveRect.top + anchor.offsetY,
        };
      }
    } catch {
      // Fall back to window scroll delta when the range rect cannot be read.
    }
  }

  const scrollDeltaX =
    typeof window !== 'undefined' ? window.scrollX - anchor.initialScrollX : 0;
  const scrollDeltaY =
    typeof window !== 'undefined' ? window.scrollY - anchor.initialScrollY : 0;

  return {
    x: anchor.initialX - scrollDeltaX,
    y: anchor.initialY - scrollDeltaY,
  };
}

export function getIconPosition(rect: DOMRect, size: OverlaySize) {
  let x = rect.right;
  let y = rect.top - 15;

  if (x + size.width + VIEWPORT_MARGIN > window.innerWidth) {
    x = rect.left - size.width - VIEWPORT_MARGIN;
  }

  if (y < VIEWPORT_MARGIN) {
    y = rect.bottom + VIEWPORT_MARGIN;
  }

  return {
    x: clamp(
      x,
      VIEWPORT_MARGIN,
      Math.max(VIEWPORT_MARGIN, window.innerWidth - size.width - VIEWPORT_MARGIN)
    ),
    y: clamp(
      y,
      VIEWPORT_MARGIN,
      Math.max(VIEWPORT_MARGIN, window.innerHeight - size.height - VIEWPORT_MARGIN)
    ),
  };
}
