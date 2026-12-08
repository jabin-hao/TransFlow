// DOM 工具函数
const EDITABLE_ANCESTOR_SELECTOR = [
  '.monaco-editor',
  '.cm-editor',
  '.CodeMirror',
  '.ace_editor',
  '.ProseMirror',
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[contenteditable="plaintext-only"]',
  '[role="textbox"]',
  '[role="searchbox"]',
  '[role="combobox"]',
].join(', ');

const EDITABLE_ROLES = new Set(['textbox', 'searchbox', 'combobox']);

// 检查元素是否为输入元素、可编辑区域或富文本/代码编辑器
export function isInputElement(element: Element | null): boolean {
  if (!element) return false;

  const tagName = element.tagName.toLowerCase();

  // 检查是否为输入元素
  if (['input', 'textarea', 'select'].includes(tagName)) {
    return true;
  }

  // 检查浏览器原生可编辑状态（覆盖 contenteditable="" / "true" / "plaintext-only"）
  if (element instanceof HTMLElement && element.isContentEditable) {
    return true;
  }

  if (element.hasAttribute('contenteditable')) {
    const contentEditable = element.getAttribute('contenteditable')?.toLowerCase();
    if (contentEditable === '' || contentEditable === 'true' || contentEditable === 'plaintext-only') {
      return true;
    }
  }

  const role = element.getAttribute('role')?.toLowerCase();
  if (role && EDITABLE_ROLES.has(role)) {
    return true;
  }

  return Boolean(element.closest(EDITABLE_ANCESTOR_SELECTOR));
}

export function isNodeInInputElement(node: Node | null | undefined): boolean {
  if (!node) {
    return false;
  }

  const element = node instanceof Element ? node : node.parentElement;
  return isInputElement(element);
}

