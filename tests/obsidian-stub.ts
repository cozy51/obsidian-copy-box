// The small part of the Obsidian API that the tested modules use, on top of jsdom.
import { StateField } from "@codemirror/state";

interface ElementOptions { cls?: string; text?: string; attr?: Record<string, string> }

export const notices: string[] = [];

export class Notice {
  constructor(message: string) { notices.push(message); }
}
export class Component {
  private loaded = false;
  load(): void { if (!this.loaded) { this.loaded = true; this.onload(); } }
  unload(): void { if (this.loaded) { this.loaded = false; this.onunload(); } }
  onload(): void {}
  onunload(): void {}
}
export class MarkdownRenderChild extends Component {
  constructor(readonly containerEl: HTMLElement) { super(); }
}
export class MarkdownView {}
export class Modal {}
export class Menu {}
export class Plugin { constructor(readonly app: unknown) {} }
export class PluginSettingTab {}
export class Setting {}
export const editorInfoField = StateField.define<unknown>({ create: () => null, update: value => value });
export const editorLivePreviewField = StateField.define<boolean>({ create: () => true, update: value => value });
export function setIcon(element: HTMLElement, icon: string): void {
  element.innerHTML = '<svg data-icon="' + icon + '"></svg>';
}
export function setTooltip(element: HTMLElement, text: string): void { element.setAttribute("aria-label", text); }
export function htmlToMarkdown(element: HTMLElement): string { return element.textContent ?? ""; }

export function installDomHelpers(window: Window & typeof globalThis): void {
  const prototype = window.HTMLElement.prototype as unknown as Record<string, unknown>;
  prototype.createEl = function (this: HTMLElement, tag: string, options: ElementOptions = {}) {
    const element = this.ownerDocument.createElement(tag);
    if (options.cls) element.className = options.cls;
    if (options.text) element.textContent = options.text;
    for (const [name, value] of Object.entries(options.attr ?? {})) element.setAttribute(name, value);
    return this.appendChild(element);
  };
  prototype.createDiv = function (this: HTMLElement, options?: ElementOptions) {
    return (this as unknown as { createEl(tag: string, options?: ElementOptions): HTMLElement }).createEl("div", options);
  };
  prototype.addClass = function (this: HTMLElement, name: string) { this.classList.add(name); };
  prototype.removeClass = function (this: HTMLElement, name: string) { this.classList.remove(name); };
}
