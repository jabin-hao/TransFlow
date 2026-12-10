const textLayers = new Map<HTMLElement, HTMLDivElement>();
let selectionAbortController: AbortController | null = null;

function resetTextLayer(endDiv: HTMLDivElement, textLayerDiv: HTMLElement) {
  textLayerDiv.append(endDiv);
  endDiv.style.width = '';
  endDiv.style.height = '';
  textLayerDiv.classList.remove('selecting');
}

function enableGlobalSelectionListener() {
  if (selectionAbortController) {
    return;
  }

  selectionAbortController = new AbortController();
  const { signal } = selectionAbortController;

  let isPointerDown = false;
  let isFirefox: boolean | undefined;
  let prevRange: Range | null = null;

  document.addEventListener(
    'pointerdown',
    () => {
      isPointerDown = true;
    },
    { signal }
  );

  const resetAllSelections = () => {
    isPointerDown = false;
    prevRange = null;
    textLayers.forEach(resetTextLayer);
  };

  document.addEventListener('pointerup', resetAllSelections, { signal });
  window.addEventListener('blur', resetAllSelections, { signal });

  document.addEventListener(
    'keyup',
    () => {
      if (!isPointerDown) {
        prevRange = null;
        textLayers.forEach(resetTextLayer);
      }
    },
    { signal }
  );

  document.addEventListener(
    'selectionchange',
    () => {
      const selection = document.getSelection();
      if (!selection || selection.rangeCount === 0) {
        prevRange = null;
        textLayers.forEach(resetTextLayer);
        return;
      }

      const activeTextLayers = new Set<HTMLElement>();
      for (let i = 0; i < selection.rangeCount; i += 1) {
        const range = selection.getRangeAt(i);
        for (const textLayerDiv of textLayers.keys()) {
          if (!activeTextLayers.has(textLayerDiv) && range.intersectsNode(textLayerDiv)) {
            activeTextLayers.add(textLayerDiv);
          }
        }
      }

      for (const [textLayerDiv, endDiv] of textLayers) {
        if (activeTextLayers.has(textLayerDiv)) {
          textLayerDiv.classList.add('selecting');
        } else {
          resetTextLayer(endDiv, textLayerDiv);
        }
      }

      if (isFirefox === undefined) {
        const firstEnd = textLayers.values().next().value as HTMLDivElement | undefined;
        isFirefox = Boolean(
          firstEnd && getComputedStyle(firstEnd).getPropertyValue('-moz-user-select') === 'none'
        );
      }
      if (isFirefox) {
        return;
      }

      const range = selection.getRangeAt(0);
      let modifyStart = false;
      try {
        modifyStart = Boolean(
          prevRange &&
            (range.compareBoundaryPoints(Range.END_TO_END, prevRange) === 0 ||
              range.compareBoundaryPoints(Range.START_TO_END, prevRange) === 0)
        );
      } catch {
        modifyStart = false;
      }

      let anchorNode: Node | null = modifyStart ? range.startContainer : range.endContainer;
      if (anchorNode?.nodeType === Node.TEXT_NODE) {
        anchorNode = anchorNode.parentNode;
      }

      if (anchorNode instanceof HTMLElement) {
        const parentTextLayer = anchorNode.parentElement?.closest('.textLayer') as HTMLElement | null;
        const endDiv = parentTextLayer ? textLayers.get(parentTextLayer) : undefined;
        if (endDiv && parentTextLayer && anchorNode.parentElement && endDiv !== anchorNode) {
          endDiv.style.width = parentTextLayer.style.width || `${parentTextLayer.clientWidth}px`;
          endDiv.style.height = parentTextLayer.style.height || `${parentTextLayer.clientHeight}px`;
          anchorNode.parentElement.insertBefore(
            endDiv,
            modifyStart ? anchorNode : anchorNode.nextSibling
          );
        }
      }

      prevRange = range.cloneRange();
    },
    { signal }
  );
}

/**
 * Registers PDF.js's official `endOfContent` selection stabilization behavior on a TextLayer
 * container so dragging across empty line/column gaps in Chromium doesn't jump to the page end.
 */
export function registerTextLayerSelection(textLayerDiv: HTMLElement): () => void {
  const endOfContent = document.createElement('div');
  endOfContent.className = 'endOfContent';
  textLayerDiv.append(endOfContent);

  const handleMouseDown = () => {
    textLayerDiv.classList.add('selecting');
  };
  textLayerDiv.addEventListener('mousedown', handleMouseDown);

  textLayers.set(textLayerDiv, endOfContent);
  enableGlobalSelectionListener();

  return () => {
    textLayerDiv.removeEventListener('mousedown', handleMouseDown);
    textLayerDiv.classList.remove('selecting');
    endOfContent.remove();
    textLayers.delete(textLayerDiv);

    if (textLayers.size === 0 && selectionAbortController) {
      selectionAbortController.abort();
      selectionAbortController = null;
    }
  };
}
