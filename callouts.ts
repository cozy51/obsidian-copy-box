import { EditorView } from "@codemirror/view";
import { htmlToMarkdown, type MarkdownPostProcessorContext, MarkdownRenderChild, MarkdownView, Notice } from "obsidian";
import {
  calloutBlock, type CalloutFormat, calloutMarkdown, type CalloutTypeFilter, calloutTypeEnabled,
  matchCallout, parseCalloutTypes, type SourceCallout, sourceCallouts,
} from "./callout-source";
import { renderedText } from "./callout-text";
import { CopyButton, writeClipboard } from "./copy-button";
import type CopyBoxPlugin from "./main";
import { LINE_ENDING } from "./markdown-text";

export type CalloutButtonVisibility = "always" | "hover" | "hidden";
export type CalloutButtonStyle = "icon" | "icon-text";

export interface CalloutSettings {
  calloutEnabled: boolean;
  calloutFormat: CalloutFormat;
  calloutVisibility: CalloutButtonVisibility;
  calloutButtonStyle: CalloutButtonStyle;
  calloutCheckmark: boolean;
  calloutNotice: boolean;
  calloutTypeFilter: CalloutTypeFilter;
  // Comma-separated, as typed.
  calloutTypes: string;
  // Empty keeps the theme color of each type.
  calloutColor: string;
  // Comma-separated types that use the color. Empty means all.
  calloutColorTypes: string;
}

export const CALLOUT_DEFAULTS: CalloutSettings = {
  calloutEnabled: true,
  calloutFormat: "body",
  calloutVisibility: "always",
  calloutButtonStyle: "icon",
  calloutCheckmark: true,
  calloutNotice: true,
  calloutTypeFilter: "all",
  calloutTypes: "",
  calloutColor: "",
  calloutColorTypes: "",
};

export const CALLOUT_FORMATS: Record<CalloutFormat, string> = {
  "body": "本文のみ",
  "title-body": "タイトルと本文",
  "markdown": "Markdown 形式（コールアウトの記法を含む）",
  "plain": "プレーンテキスト（本文・記法なし）",
};

interface RenderedSection {
  root: HTMLElement;
  context: MarkdownPostProcessorContext;
}

function childWithClass(parent: HTMLElement, cls: string): HTMLElement | null {
  return Array.from(parent.children).find(child => child.classList.contains(cls)) as HTMLElement | undefined ?? null;
}

function describeCallout(callout: HTMLElement): { type: string; title: string } {
  const title = childWithClass(callout, "callout-title");
  return {
    type: (callout.dataset.callout ?? "").toLowerCase(),
    title: (title && childWithClass(title, "callout-title-inner")?.textContent?.trim()) ?? "",
  };
}

// The callouts that come from the same source as root, without those of notes embedded in it.
function ownCallouts(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(".callout")).filter(callout => {
    const embed = callout.closest(".internal-embed");
    return !embed || embed === root || !root.contains(embed);
  });
}

class CalloutCopyControl extends MarkdownRenderChild {
  private controls: HTMLElement | null = null;
  private button: CopyButton | null = null;

  constructor(readonly callout: HTMLElement, private readonly owner: CalloutCopy,
    private readonly section?: RenderedSection) {
    super(callout);
  }

  onload(): void {
    this.owner.controls.set(this.callout, this);
    this.applySettings();
  }

  onunload(): void {
    this.removeButton();
    this.setColor("");
    if (this.owner.controls.get(this.callout) === this) this.owner.controls.delete(this.callout);
  }

  private removeButton(): void {
    this.button?.dispose();
    this.controls?.remove();
    this.button = this.controls = null;
  }

  // Obsidian and themes read --callout-color; styles.css covers themes that expect another format.
  private setColor(color: string): void {
    const { classList, style } = this.callout;
    if (!color && !classList.contains("copy-box-callout-colored")) return;
    classList.toggle("copy-box-callout-colored", Boolean(color));
    for (const name of ["--callout-color", "--copy-box-callout-color"]) {
      if (color) style.setProperty(name, color);
      else style.removeProperty(name);
    }
  }

  applySettings(): void {
    const { settings } = this.owner.plugin;
    const type = this.callout.dataset.callout ?? "";
    this.setColor(this.owner.colorEnabled(type) ? settings.calloutColor : "");
    if (!settings.calloutEnabled || settings.calloutVisibility === "hidden" ||
      !this.owner.typeEnabled(type)) {
      this.removeButton();
      return;
    }
    if (!this.button || !this.controls) this.addButton();
    if (!this.button || !this.controls) return;
    this.button.setLabel("コールアウトをコピー: " + CALLOUT_FORMATS[settings.calloutFormat]);
    this.controls.classList.toggle("copy-box-callout-hover", settings.calloutVisibility === "hover");
    // CSS shows the text, so it never becomes part of the title or of a selection.
    if (settings.calloutButtonStyle === "icon-text") this.button.el.dataset.text = "コピー";
    else delete this.button.el.dataset.text;
  }

  private addButton(): void {
    const title = childWithClass(this.callout, "callout-title");
    if (!title) return;
    // HTML that was cloned together with a button would show a second one.
    childWithClass(title, "copy-box-callout-controls")?.remove();
    this.controls = title.createDiv({ cls: "copy-box-callout-controls" });
    this.button = new CopyButton(this.controls, "copy-box-copy-button", "コールアウトをコピー");
    // These listeners belong to the button only and go away with it.
    // Pressing the button must not move the cursor into the callout, and a click must not fold it.
    this.controls.addEventListener("mousedown", event => event.preventDefault());
    this.controls.addEventListener("click", event => event.stopPropagation());
    this.controls.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") event.stopPropagation();
    });
    this.button.el.addEventListener("click", () => void this.copy());
  }

  private async copy(): Promise<void> {
    const { settings } = this.owner.plugin;
    const button = this.button;
    if (!button) return;
    const text = this.text(settings.calloutFormat);
    if (!text) {
      new Notice("コールアウトにコピーする本文がありません。");
      return;
    }
    if (!await writeClipboard(this.callout, text)) return;
    // The view can remove the button while the clipboard is written.
    if (settings.calloutCheckmark && button === this.button) button.showCopied();
    if (settings.calloutNotice) new Notice("コピーしました");
  }

  private text(format: CalloutFormat): string {
    if (format === "plain") {
      const content = childWithClass(this.callout, "callout-content");
      return content ? renderedText(content, element => this.owner.copyBoxText(element)) : "";
    }
    const source = this.findSource() ?? this.sourceFromHtml();
    return calloutMarkdown(source, format, describeCallout(this.callout).title);
  }

  // Reads the note when the button is pressed, so edits elsewhere in the note do not matter.
  private findSource(): SourceCallout | null {
    const match = (root: HTMLElement, find: (count: number) => SourceCallout[]) => {
      const rendered = ownCallouts(root);
      return matchCallout(find(rendered.length), rendered.map(describeCallout), rendered.indexOf(this.callout));
    };
    const widget = this.callout.closest<HTMLElement>(".cm-callout");
    const embed = this.callout.closest(".internal-embed");
    if (widget && !(embed && widget.contains(embed))) {
      const editor = widget.closest<HTMLElement>(".cm-editor");
      const view = editor && EditorView.findFromDOM(editor);
      if (!view) return null;
      const { doc } = view.state;
      const block = calloutBlock(line => line < doc.lines ? doc.line(line + 1).text : undefined,
        doc.lineAt(view.posAtDOM(widget)).number - 1);
      // Callouts in the next list items can follow in the same block.
      return match(widget, count => sourceCallouts(block).slice(0, count));
    }
    const section = this.section?.context.getSectionInfo(this.section.root);
    if (!this.section || !section) return null;
    const lines = section.text.split(LINE_ENDING).slice(section.lineStart, section.lineEnd + 1);
    return match(this.section.root, () => sourceCallouts(lines));
  }

  // Other plugins can render a callout that no note contains: rebuild its Markdown.
  private sourceFromHtml(): SourceCallout {
    const { type, title } = describeCallout(this.callout);
    const content = childWithClass(this.callout, "callout-content")?.cloneNode(true) as HTMLElement | undefined;
    content?.querySelectorAll("button, .copy-box-callout-controls").forEach(element => element.remove());
    const body = content ? htmlToMarkdown(content).trim() : "";
    const { calloutFold: fold, calloutMetadata: metadata } = this.callout.dataset;
    const header = "> [!" + type + (metadata ? "|" + metadata : "") + "]" + (fold ?? "") + (title ? " " + title : "");
    return { type, title, lines: [header, ...(body ? body.split("\n").map(line => ("> " + line).trimEnd()) : [])] };
  }
}

// Adds a copy button to every callout. Obsidian passes the callouts of both views through the
// Markdown post processor once, so nothing has to watch the page for changes.
export class CalloutCopy {
  readonly controls = new Map<HTMLElement, CalloutCopyControl>();
  // Buttons added outside the post processor. No view unloads them, so they are dropped here.
  private readonly adopted = new Set<CalloutCopyControl>();
  private readonly parsedTypes = new Map<"calloutTypes" | "calloutColorTypes", { value: string; types: Set<string> }>();

  constructor(readonly plugin: CopyBoxPlugin) {}

  typeEnabled(type: string): boolean {
    return calloutTypeEnabled(type, this.plugin.settings.calloutTypeFilter, this.typesOf("calloutTypes"));
  }

  colorEnabled(type: string): boolean {
    return calloutTypeEnabled(type, "include", this.typesOf("calloutColorTypes"));
  }

  private typesOf(key: "calloutTypes" | "calloutColorTypes"): Set<string> {
    const value = this.plugin.settings[key];
    let parsed = this.parsedTypes.get(key);
    if (parsed?.value !== value) {
      parsed = { value, types: parseCalloutTypes(value) };
      this.parsedTypes.set(key, parsed);
    }
    return parsed.types;
  }

  copyBoxText(element: Element): string | undefined {
    if (!element.classList.contains("block-language-copybox")) return undefined;
    for (const box of this.plugin.rendered) if (box.containerEl === element) return box.copyText;
    return undefined;
  }

  process(root: HTMLElement, context: MarkdownPostProcessorContext): void {
    for (const control of this.adopted) {
      if (control.callout.isConnected) continue;
      control.unload();
      this.adopted.delete(control);
    }
    for (const callout of root.querySelectorAll<HTMLElement>(".callout")) {
      if (this.controls.has(callout)) continue;
      context.addChild(new CalloutCopyControl(callout, this, { root, context }));
    }
  }

  // Notes that were already open when the plugin was enabled have been rendered without it.
  attachToOpenViews(): void {
    this.plugin.app.workspace.iterateAllLeaves(({ view }) => {
      const missing = Array.from(view.containerEl.querySelectorAll<HTMLElement>(".callout"))
        .filter(callout => !this.controls.has(callout));
      // Reading view also keeps sections that are scrolled away and not in the page: render it again.
      const reading = view instanceof MarkdownView ? view.previewMode.containerEl : null;
      if (view instanceof MarkdownView && (view.data.includes("[!") || missing.some(callout => reading?.contains(callout)))) {
        view.previewMode.rerender(true);
      }
      for (const callout of missing) {
        if (reading?.contains(callout)) continue;
        const control = new CalloutCopyControl(callout, this);
        control.load();
        this.adopted.add(control);
      }
    });
  }

  applySettings(): void {
    for (const control of [...this.controls.values()]) control.applySettings();
  }

  unload(): void {
    for (const control of [...this.controls.values()]) control.unload();
    this.controls.clear();
    this.adopted.clear();
  }
}
