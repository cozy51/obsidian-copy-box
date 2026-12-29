import { Notice, setIcon, setTooltip } from "obsidian";

// The buttons and the copy action that Copy Box and callouts share.

export function createIconButton(parent: HTMLElement, cls: string, icon: string, label: string): HTMLButtonElement {
  const button = parent.createEl("button", { cls: "copy-box-button " + cls, attr: { type: "button" } });
  setIcon(button, icon);
  button.setAttribute("aria-label", label);
  setTooltip(button, label);
  return button;
}

// Writes with the clipboard of the window that shows the element, which can be a pop-out window.
export async function writeClipboard(element: HTMLElement, text: string): Promise<boolean> {
  try {
    const clipboard = element.ownerDocument.defaultView?.navigator.clipboard;
    if (!clipboard) throw new Error("Clipboard unavailable");
    await clipboard.writeText(text);
    return true;
  } catch {
    new Notice("コピーできませんでした。クリップボードへのアクセスを確認してください。");
    return false;
  }
}

export class CopyButton {
  readonly el: HTMLButtonElement;
  private timer = 0;

  constructor(parent: HTMLElement, cls: string, private label: string) {
    this.el = createIconButton(parent, cls, "copy", label);
  }

  setLabel(label: string): void {
    if (label === this.label) return;
    this.label = label;
    if (this.timer) return;
    this.el.setAttribute("aria-label", label);
    setTooltip(this.el, label);
  }

  // Show a check mark for a moment.
  showCopied(): void {
    const view = this.el.ownerDocument.defaultView;
    if (!view) return;
    if (this.timer) view.clearTimeout(this.timer);
    setIcon(this.el, "check");
    this.el.addClass("copy-box-copied");
    this.el.setAttribute("aria-label", "コピーしました");
    this.timer = view.setTimeout(() => {
      this.timer = 0;
      setIcon(this.el, "copy");
      this.el.removeClass("copy-box-copied");
      this.el.setAttribute("aria-label", this.label);
    }, 1500);
  }

  dispose(): void {
    if (this.timer) this.el.ownerDocument.defaultView?.clearTimeout(this.timer);
    this.timer = 0;
  }
}
