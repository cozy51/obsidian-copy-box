import { ensureSyntaxTree } from "@codemirror/language";
import { Prec } from "@codemirror/state";
import { EditorView, keymap, type ViewUpdate } from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";
import { parser } from "@lezer/markdown";
import {
  type App,
  type ButtonComponent,
  type ColorComponent,
  type Editor,
  type EditorChange,
  type EditorPosition,
  editorInfoField,
  editorLivePreviewField,
  type MarkdownPostProcessorContext,
  MarkdownRenderChild,
  MarkdownView,
  Menu,
  Modal,
  Notice,
  Plugin,
  PluginSettingTab,
  type RGB,
  Setting,
  setTooltip,
  type TFile,
} from "obsidian";
import type { CalloutFormat, CalloutTypeFilter } from "./callout-source";
import {
  CALLOUT_DEFAULTS, CALLOUT_FORMATS, type CalloutButtonStyle, type CalloutButtonVisibility, CalloutCopy,
  type CalloutSettings,
} from "./callouts";
import { CopyButton, createIconButton, writeClipboard } from "./copy-button";
import { columns, LINE_ENDING, stripIndent } from "./markdown-text";

type DesignPreset = "classic" | "modern-blue" | "modern-purple" | "light-brown" | "ivory" | "minimal" | "custom";
type Palette = Exclude<DesignPreset, "custom">;
type ShadowLevel = "none" | "weak" | "medium" | "strong";

interface CopyBoxSettings extends CalloutSettings {
  preset: DesignPreset;
  // The preset whose theme-aware colors apply where a color setting is empty.
  palette: Palette;
  background: string;
  color: string;
  fontSize: string;
  border: boolean;
  borderColor: string;
  radius: number;
  padding: number;
  outerMargin: number;
  indentWidth: number;
  defaultIndent: number;
  iconOnHover: boolean;
  clickToCopy: boolean;
  // Splits a line into parts that copy one by one. Empty turns it off.
  separator: string;
  // Shows bold, inline code, list items and headings; copies the text as written.
  markdown: boolean;
  collapseLines: number;
  gradient: boolean;
  gradientStart: string;
  gradientEnd: string;
  gradientAngle: number;
  accent: boolean;
  accentGradient: boolean;
  accentColor: string;
  accentEndColor: string;
  accentWidth: number;
  shadow: ShadowLevel;
}

const DEFAULTS: CopyBoxSettings = {
  preset: "modern-purple",
  palette: "modern-purple",
  background: "",
  color: "",
  fontSize: "",
  border: false,
  borderColor: "",
  radius: 10,
  padding: 12,
  outerMargin: 4,
  indentWidth: 24,
  defaultIndent: 1,
  iconOnHover: false,
  clickToCopy: false,
  separator: "||",
  markdown: true,
  collapseLines: 20,
  gradient: true,
  gradientStart: "",
  gradientEnd: "",
  gradientAngle: 135,
  accent: true,
  accentGradient: true,
  accentColor: "",
  accentEndColor: "",
  accentWidth: 3,
  shadow: "weak",
  ...CALLOUT_DEFAULTS,
};

const CLEARED_COLORS = {
  background: "",
  color: "",
  borderColor: "",
  gradientStart: "",
  gradientEnd: "",
  accentColor: "",
  accentEndColor: "",
} satisfies Partial<CopyBoxSettings>;

const PRESETS: Record<Palette, { name: string; settings: Partial<CopyBoxSettings> }> = {
  "classic": {
    name: "Classic（従来のデザイン）",
    settings: { gradient: false, accent: false, shadow: "none", border: false, radius: 8 },
  },
  "modern-blue": {
    name: "Modern Blue（薄いブルーのグラデーション）",
    settings: {
      gradient: true, gradientAngle: 135, accent: true, accentGradient: false, accentWidth: 3,
      shadow: "weak", border: false, radius: 10,
    },
  },
  "modern-purple": {
    name: "Modern Purple（薄い青紫のグラデーション）",
    settings: {
      gradient: true, gradientAngle: 135, accent: true, accentGradient: true, accentWidth: 3,
      shadow: "weak", border: false, radius: 10,
    },
  },
  "light-brown": {
    name: "Light Brown（明るいブラウンのグラデーション）",
    settings: {
      gradient: true, gradientAngle: 135, accent: true, accentGradient: true, accentWidth: 3,
      shadow: "weak", border: false, radius: 10,
    },
  },
  "ivory": {
    name: "Ivory（やわらかいアイボリー）",
    settings: {
      gradient: true, gradientAngle: 135, accent: true, accentGradient: true, accentWidth: 3,
      shadow: "weak", border: true, radius: 10,
    },
  },
  "minimal": {
    name: "Minimal（単色・細い枠線・影なし）",
    settings: { gradient: false, accent: false, shadow: "none", border: true, radius: 6 },
  },
};

// Changing one of these by hand turns the preset into Custom.
const DESIGN_KEYS = new Set<keyof CopyBoxSettings>([
  ...Object.keys(CLEARED_COLORS) as (keyof CopyBoxSettings)[],
  "border", "radius", "gradient", "gradientAngle", "accent", "accentGradient", "accentWidth", "shadow",
]);

// Dark Brown was replaced by the lighter Light Brown; old names show the new preset.
const RENAMED_PRESETS = new Map<string, Palette>([["dark-brown", "light-brown"]]);

// Settings saved before design presets existed keep their look.
function migrateSettings(saved: Partial<CopyBoxSettings> | null): CopyBoxSettings {
  if (!saved || typeof saved !== "object") return { ...DEFAULTS };
  if ("preset" in saved) {
    const settings = { ...DEFAULTS, ...saved };
    settings.preset = RENAMED_PRESETS.get(settings.preset) ?? settings.preset;
    settings.palette = RENAMED_PRESETS.get(settings.palette) ?? settings.palette;
    return settings;
  }
  const customized = Boolean(saved.background || saved.color || saved.borderColor || saved.border ||
    (saved.radius !== undefined && saved.radius !== 8));
  return {
    ...DEFAULTS,
    radius: 8,
    ...saved,
    preset: customized ? "custom" : "classic",
    palette: "classic",
    gradient: false,
    accent: false,
    shadow: "none",
  };
}

const LIST_START = /^([ \t]*)(?:[-+*]|\d{1,9}[.)])(?:[ \t]+|$)/;
const FENCE_START = /^((?:[ \t]*(?:>[ \t]?|(?:[-+*]|\d{1,9}[.)])[ \t]+))*[ \t]*)(`{3,}|~{3,})[ \t]*copybox(?=[ \t]|$)(.*)$/;
// Full-width or no-break spaces, or a closing fence indented too far for its
// container, make Markdown treat the rest of the note as part of the box.
const LOOSE_CLOSING = /^([ \t\u00a0\u3000>]*)(`{3,}|~{3,})[ \t\u00a0\u3000]*$/;
const INDENT_ATTRIBUTE = /([ \t]+)indent=(\d+)(?=[ \t]|$)/;
// Codeblock Customizer skips code blocks whose opening line has this word.
// Its language exclusion setting cannot match a fence that starts on a list item line.
const EXCLUDE_FLAG = /(?:^|[ \t])exclude(?=[ \t]|$)/i;
const CODEBLOCK_CUSTOMIZER = "codeblock-customizer";
const CALLOUT_COPY_BUTTONS = "callout-copy-buttons";
const MAX_INDENT = 99;
// How long a note can take to load its text and cursor after it opens, in milliseconds.
const OPENING_TIME = 2000;
// A box without indent= in its opening fence sits one level in, like a new box by default.
const OMITTED_INDENT = 1;

// Each color setting, the variable it sets, and the resolved color that the box shows.
const COLOR_VARIABLES = {
  background: ["--copy-box-background", "--copy-box-effective-background"],
  color: ["--copy-box-color", "--copy-box-effective-color"],
  borderColor: ["--copy-box-border-color", "--copy-box-effective-border"],
  gradientStart: ["--copy-box-gradient-start", "--copy-box-effective-start"],
  gradientEnd: ["--copy-box-gradient-end", "--copy-box-effective-end"],
  accentColor: ["--copy-box-accent-color", "--copy-box-effective-accent"],
  accentEndColor: ["--copy-box-accent-end-color", "--copy-box-effective-accent-end"],
} as const;
type BoxColorSetting = keyof typeof COLOR_VARIABLES;

// An empty setting removes its variable, so the preset or theme color applies.
function applyBoxStyle(element: HTMLElement, settings: CopyBoxSettings): void {
  const { style, classList } = element;
  for (const key of Object.keys(COLOR_VARIABLES) as BoxColorSetting[]) {
    style.setProperty(COLOR_VARIABLES[key][0], settings[key]);
  }
  style.setProperty("--copy-box-font-size", settings.fontSize ? settings.fontSize + "px" : "");
  style.setProperty("--copy-box-radius", settings.radius + "px");
  style.setProperty("--copy-box-padding", settings.padding + "px");
  style.setProperty("--copy-box-outer-margin", settings.outerMargin + "px");
  style.setProperty("--copy-box-indent-width", settings.indentWidth + "px");
  style.setProperty("--copy-box-gradient-angle", settings.gradientAngle + "deg");
  style.setProperty("--copy-box-accent-width", settings.accentWidth + "px");

  for (const palette of Object.keys(PRESETS)) {
    classList.toggle("copy-box-palette-" + palette, palette === settings.palette);
  }
  for (const shadow of ["weak", "medium", "strong"]) {
    classList.toggle("copy-box-shadow-" + shadow, shadow === settings.shadow);
  }
  classList.toggle("copy-box-gradient", settings.gradient);
  classList.toggle("copy-box-accent", settings.accent);
  classList.toggle("copy-box-accent-gradient", settings.accentGradient);
  classList.toggle("copy-box-bordered", settings.border);
  classList.toggle("copy-box-hover-icon", settings.iconOnHover);
  classList.toggle("copy-box-clickable", settings.clickToCopy);
}

interface CopyBoxFence {
  opening: EditorPosition;
  closing: EditorPosition;
  info: string;
}

let parsedMarkdown: { text: string; bodyStart: number; tree: ReturnType<typeof parser.parse> } | undefined;

function encodeLineEndings(text: string): { lines: string[]; info: string } {
  const endings = text.match(LINE_ENDING) ?? [];
  let info = "";
  if (endings.some(ending => ending !== "\n")) {
    if (endings.every(ending => ending === "\r\n")) {
      info = " eol=crlf";
    } else if (endings.every(ending => ending === "\r")) {
      info = " eol=cr";
    } else {
      const codes = endings.map(ending => ending === "\n" ? "0" : ending === "\r\n" ? "1" : "2");
      info = " eol=" + codes.join("");
    }
  }
  return { lines: text.split(LINE_ENDING), info };
}

function restoreLineEndings(text: string, info: string): string {
  const eol = fenceAttributes(info).trim().match(/(?:^|\s)eol=(crlf|cr|[012]+)(?=\s|$)/)?.[1];
  if (eol === "crlf") return text.replace(/\n/g, "\r\n");
  if (eol === "cr") return text.replace(/\n/g, "\r");
  if (!eol || eol.length !== (text.match(/\n/g)?.length ?? 0)) return text;
  let index = 0;
  const endings = ["\n", "\r\n", "\r"];
  return text.replace(/\n/g, () => endings[Number(eol[index++])]);
}

// ---- Parts split by the separator ----
// "folder\\||file.xlsx" shows two parts that copy one by one; the whole copy drops the separator.
// Spaces and tabs around the separator are left out of both.

function separatorPattern(separator: string): RegExp | null {
  if (!separator) return null;
  return new RegExp("[ \\t]*" + separator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[ \\t]*");
}

function splitParts(line: string, pattern: RegExp | null): string[] {
  return pattern ? line.split(pattern) : [line];
}

function joinParts(text: string, separator: string): string {
  const pattern = separatorPattern(separator);
  if (!pattern || !text.includes(separator)) return text;
  return text.split("\n").map(line => splitParts(line, pattern).join("")).join("\n");
}

// ---- A small part of Markdown, for display only ----
// Only **bold**, `code`, list items and headings. Backslashes, single * and _ stay as written,
// so paths and part numbers look the same as they copy.

const MARKDOWN_HINT = /\*\*|`|^[ \t]*(?:[-+*][ \t]|#{1,6}[ \t])/m;
const MARKDOWN_INLINE = /`([^`\n]+)`|\*\*(?![\s*])(.+?)(?<![\s*])\*\*/g;

function renderMarkdownInline(parent: HTMLElement, text: string): void {
  let last = 0;
  for (const match of text.matchAll(MARKDOWN_INLINE)) {
    if (match.index > last) parent.appendText(text.slice(last, match.index));
    if (match[1] !== undefined) parent.createEl("code", { cls: "copy-box-md-code", text: match[1] });
    else renderMarkdownInline(parent.createEl("strong"), match[2]);
    last = match.index + match[0].length;
  }
  if (last < text.length) parent.appendText(text.slice(last));
}

function renderMarkdownLine(parent: HTMLElement, line: string): void {
  const heading = /^#{1,6}[ \t]+(.*)$/.exec(line);
  if (heading) {
    renderMarkdownInline(parent.createDiv({ cls: "copy-box-line copy-box-md-heading" }), heading[1]);
    return;
  }
  const item = /^([ \t]*)[-+*][ \t]+(.*)$/.exec(line);
  if (item) {
    // Wrapped lines of an item start under its text, not under the bullet.
    const row = parent.createDiv({ cls: "copy-box-line copy-box-md-item" });
    const indent = item[1].replace(/\t/g, "    ").length;
    row.style.setProperty("--copy-box-md-indent", indent + "ch");
    row.createSpan({ cls: "copy-box-md-bullet", text: "•", attr: { "aria-hidden": "true" } });
    renderMarkdownInline(row, item[2]);
    return;
  }
  renderMarkdownInline(parent.createDiv({ cls: "copy-box-line" }), line);
}

function indentLevel(info: string): number {
  return Math.min(MAX_INDENT, Number(INDENT_ATTRIBUTE.exec(fenceAttributes(info))?.[2] ?? OMITTED_INDENT));
}

// ---- Box titles in the opening fence: title="..." ----
// A box shows its title only when it has one.

const TITLE_ATTRIBUTE = /(^|[ \t]+)title="((?:[^"\\]|\\.)*)"/;
// Earlier versions wrote these; they no longer change anything and are removed on edit.
const TITLE_DISPLAY = /(?:^|[ \t]+)(show|hide)-title(?=[ \t]|$)/g;

interface BoxDraft {
  text: string;
  title: string;
  // A preset key, or empty to follow the design settings.
  preset: string;
}

// The other options, without the title text that could contain words like indent=.
function fenceAttributes(info: string): string {
  return info.replace(TITLE_ATTRIBUTE, "$1");
}

function boxTitle(info: string): string {
  return TITLE_ATTRIBUTE.exec(info)?.[2].replace(/\\(.)/g, "$1").trim() ?? "";
}

// Change the options other than the title, and keep the title as it is.
function editFenceAttributes(info: string, edit: (attributes: string) => string): string {
  const title = TITLE_ATTRIBUTE.exec(info);
  const edited = edit(title ? info.replace(TITLE_ATTRIBUTE, "") : info);
  return title ? edited.replace(/[ \t]*$/, trailing => " " + title[0].trimStart() + trailing) : edited;
}

function titleOptions(title: string): string {
  // A backtick fence cannot have a backtick in its opening line.
  const text = title.replace(/[\r\n]+/g, " ").replace(/`/g, "'").trim();
  return text ? ' title="' + text.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"' : "";
}

function setFenceTitle(info: string, title: string): string {
  const attributes = editFenceAttributes(info, rest => rest.replace(TITLE_DISPLAY, "")).replace(TITLE_ATTRIBUTE, "");
  return attributes.replace(/[ \t]*$/, trailing => titleOptions(title) + trailing);
}

// ---- A design preset for one box: preset=modern-blue ----
// A box without it follows the design settings.

const PRESET_ATTRIBUTE = /([ \t]+)preset=(\S*)(?=[ \t]|$)/;

function isPalette(value: string): value is Palette {
  return Object.prototype.hasOwnProperty.call(PRESETS, value);
}

function boxPreset(info: string): Palette | "" {
  const value = PRESET_ATTRIBUTE.exec(fenceAttributes(info))?.[2] ?? "";
  return isPalette(value) ? value : RENAMED_PRESETS.get(value) ?? "";
}

function presetOption(preset: string): string {
  return isPalette(preset) ? " preset=" + preset : "";
}

function setFencePreset(info: string, preset: string): string {
  return editFenceAttributes(info, attributes => {
    const rest = attributes.replace(new RegExp(PRESET_ATTRIBUTE.source, "g"), "");
    return preset ? appendFenceOption(rest, "preset=" + preset) : rest;
  });
}

// The design settings with a box's own preset in place of the design part.
function boxSettings(settings: CopyBoxSettings, info: string): CopyBoxSettings {
  const preset = boxPreset(info);
  return preset ? { ...settings, ...PRESETS[preset].settings, ...CLEARED_COLORS, palette: preset } : settings;
}

function fenceOptions(markdown: string): string {
  if (!markdown.includes("indent=") && !markdown.includes("eol=") && !markdown.includes("title") &&
    !markdown.includes("preset=")) return "";
  return markdown.split(LINE_ENDING).flatMap(line => {
    const opening = FENCE_START.exec(line);
    return opening ? [opening[3]] : [];
  }).join("\n");
}

function fencedNodeAt(markdown: string, offset: number, side: -1 | 1 = 1): { node: SyntaxNode; bodyStart: number } | null {
  if (parsedMarkdown?.text !== markdown) {
    const bodyStart = /^---[ \t]*\n(?:[^\n]*\n)*?---[ \t]*(?:\n|$)/.exec(markdown)?.[0].length ?? 0;
    parsedMarkdown = { text: markdown, bodyStart, tree: parser.parse(markdown.slice(bodyStart)) };
  }
  const { tree, bodyStart } = parsedMarkdown;
  if (offset < bodyStart) return null;

  let node = tree.resolveInner(offset - bodyStart, side);
  while (node.name !== "FencedCode" && node.parent) node = node.parent;
  return node.name === "FencedCode" ? { node, bodyStart } : null;
}

function copyBoxFenceAt(editor: Editor, position: EditorPosition): CopyBoxFence | null {
  const fence = fencedNodeAt(editor.getValue(), editor.posToOffset(position));
  if (!fence) return null;
  const { node, bodyStart } = fence;
  const marks = node.getChildren("CodeMark");
  if (marks.length !== 2) return null;

  const opening = editor.offsetToPos(marks[0].from + bodyStart);
  const closing = editor.offsetToPos(marks[1].to + bodyStart);
  const line = FENCE_START.exec(editor.getLine(opening.line));
  if (!line || line[1].length !== opening.ch) return null;
  return { opening, closing, info: line[3] };
}

function findCopyBoxFence(editor: Editor, wholeSelection: boolean): CopyBoxFence | null {
  const selected = editor.somethingSelected();
  if ((wholeSelection && !selected) || editor.listSelections().length !== 1) return null;
  const from = editor.getCursor("from");
  const openingLine = FENCE_START.exec(editor.getLine(from.line));
  if (selected && (!openingLine || from.ch > openingLine[1].length)) return null;

  // Locate real fences inside their Markdown containers, including nested lists.
  const probe = openingLine ? { line: from.line, ch: openingLine[1].length + 1 } : from;
  const box = copyBoxFenceAt(editor, probe);
  if (!box) return null;

  if (selected) {
    const to = editor.getCursor("to");
    const { opening, closing } = box;
    const includesEnd = (to.line === closing.line && to.ch >= closing.ch) ||
      (to.line === closing.line + 1 && to.ch === 0);
    if (from.line !== opening.line || !includesEnd) return null;
  }
  return box;
}

// Where to put a cursor that is in a box or right before it, so that Live Preview shows the box and not its code.
// Null when the cursor is elsewhere, or when no line follows the box.
export function positionPastBox(editor: Editor): EditorPosition | null {
  if (editor.somethingSelected()) return null;
  const cursor = editor.getCursor();
  let box = findCopyBoxFence(editor, false);
  // The end of the closing fence already counts as outside the box in Markdown, but still shows the code.
  if (!box && cursor.ch > 0) box = copyBoxFenceAt(editor, { line: cursor.line, ch: cursor.ch - 1 });
  if (!box) return null;
  while (box) {
    const line: number = box.closing.line + 1;
    if (line >= editor.lineCount()) return null;
    const opening = FENCE_START.exec(editor.getLine(line));
    box = opening && copyBoxFenceAt(editor, { line, ch: opening[1].length + 1 });
    if (!box) return { line, ch: 0 };
  }
  return null;
}

function closingFenceRepairs(editor: Editor, lines: Iterable<number>): EditorChange[] {
  const markdown = editor.getValue();
  const changes: EditorChange[] = [];
  const repaired = new Set<number>();
  for (const line of lines) {
    if (line < 0 || line >= editor.lineCount()) continue;
    const text = editor.getLine(line);
    const loose = LOOSE_CLOSING.exec(text);
    if (!loose) continue;

    // A line that is not indented for its list also ends an unclosed fence.
    const fence = fencedNodeAt(markdown, editor.posToOffset({ line, ch: loose[1].length })) ??
      (line > 0 ? fencedNodeAt(markdown, editor.posToOffset({ line: line - 1, ch: editor.getLine(line - 1).length }), -1) : null);
    if (!fence || repaired.has(fence.node.from)) continue;
    const marks = fence.node.getChildren("CodeMark");
    const openingLine = editor.offsetToPos(marks[0].from + fence.bodyStart).line;
    if (openingLine >= line) continue;
    if (marks.length === 2 && editor.offsetToPos(marks[1].from + fence.bodyStart).line <= line) continue;
    const opening = FENCE_START.exec(editor.getLine(openingLine));
    if (!opening || loose[2][0] !== opening[2][0] || loose[2].length < opening[2].length) continue;

    // Continue the opening line's containers, without its list markers.
    const prefix = opening[1].replace(/(?:[-+*]|\d{1,9}[.)])(?=[ \t])/g, marker => " ".repeat(marker.length));
    if (loose[1].split(">").length !== prefix.split(">").length) continue;
    const closing = prefix + opening[2];
    repaired.add(fence.node.from);
    if (closing === text) continue;
    changes.push({ from: { line, ch: 0 }, to: { line, ch: text.length }, text: closing });
  }
  return changes;
}

function repairClosingFences(editor: Editor, lines: Iterable<number>): void {
  const changes = closingFenceRepairs(editor, lines);
  if (changes.length) editor.transaction({ changes });
}

function appendFenceOption(info: string, option: string): string {
  return info.replace(/[ \t]*$/, trailing => " " + option + trailing);
}

// Add the exclude flag to real Copy Box fences, not to examples inside other code blocks.
function excludeFromCodeblockCustomizer(editor: Editor): void {
  const changes: EditorChange[] = [];
  for (let line = 0; line < editor.lineCount(); line++) {
    const text = editor.getLine(line);
    const opening = FENCE_START.exec(text);
    if (!opening || EXCLUDE_FLAG.test(fenceAttributes(opening[3]))) continue;
    const box = copyBoxFenceAt(editor, { line, ch: opening[1].length + 1 });
    if (!box || box.opening.line !== line) continue;
    const from = text.length - opening[3].length;
    changes.push({ from: { line, ch: from }, to: { line, ch: text.length }, text: appendFenceOption(opening[3], "exclude") });
  }
  if (changes.length) editor.transaction({ changes });
}

function changeIndent(editor: Editor, box: CopyBoxFence, step: number): void {
  const level = indentLevel(box.info);
  const next = Math.max(0, Math.min(MAX_INDENT, level + step));
  if (next === level) return;

  const info = editFenceAttributes(box.info, attributes => INDENT_ATTRIBUTE.test(attributes)
    ? attributes.replace(INDENT_ATTRIBUTE, "$1indent=" + next)
    : appendFenceOption(attributes, "indent=" + next));
  const line = box.opening.line;
  const end = editor.getLine(line).length;
  const selection = editor.somethingSelected()
    ? { from: editor.getCursor("anchor"), to: editor.getCursor("head") }
    : undefined;
  editor.transaction({
    changes: [{ from: { line, ch: end - box.info.length }, to: { line, ch: end }, text: info }],
    selection,
  });
}

function isCommentedFence(view: EditorView, editor: Editor, box: CopyBoxFence): boolean {
  // Obsidian comments use %% and are outside CommonMark.
  const offset = editor.posToOffset(box.opening) + 1;
  return ensureSyntaxTree(view.state, offset, 25)?.resolveInner(offset, 1).name.split("_").includes("comment") ?? false;
}

function indentSelectedBox(view: EditorView, step: number): boolean {
  if (view.state.selection.ranges.length !== 1 || view.state.selection.main.empty) return false;
  const editor = view.state.field(editorInfoField, false)?.editor;
  if (!editor) return false;
  const box = findCopyBoxFence(editor, true);
  if (!box || isCommentedFence(view, editor, box)) return false;
  changeIndent(editor, box, step);
  return true;
}

function indentListItemAfterBox(view: EditorView, unit: string): boolean {
  if (view.state.selection.ranges.length !== 1) return false;
  const editor = view.state.field(editorInfoField, false)?.editor;
  if (!editor) return false;
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  if (from.line !== to.line) return false;
  const item = LIST_START.exec(editor.getLine(from.line));
  if (!item) return false;

  // Obsidian looks for the previous list item and stops at the Copy Box between them.
  let previous = from.line - 1;
  while (previous >= 0 && !editor.getLine(previous).trim()) previous--;
  if (previous < 0) return false;
  const closingText = editor.getLine(previous);
  const box = copyBoxFenceAt(editor, { line: previous, ch: closingText.length - closingText.trimStart().length });
  if (!box || box.closing.line !== previous || isCommentedFence(view, editor, box)) return false;

  const changes: EditorChange[] = [];
  let parentItem: RegExpExecArray | null;
  const fence = fencedNodeAt(editor.getValue(), editor.posToOffset(box.opening) + 1);
  const listItem = fence?.node.parent;
  if (fence && listItem?.name === "ListItem") {
    parentItem = LIST_START.exec(editor.getLine(editor.offsetToPos(listItem.from + fence.bodyStart).line));
  } else {
    // A box at the left edge ends the list. Move it into the item right above it
    // so that the following item stays in the same list.
    const above = box.opening.ch === 0 ? adjacentListItem(editor, box.opening.line) : null;
    if (!above) return false;
    parentItem = above;
    const prefix = " ".repeat(columns(above[0]));
    for (let line = box.opening.line; line <= box.closing.line; line++) {
      changes.push({ from: { line, ch: 0 }, text: prefix });
    }
  }
  if (!parentItem) return false;

  // Like Obsidian, allow at most one level deeper than the previous list item.
  const width = columns(item[1]);
  const next = item[1] + unit;
  if (columns(next) > columns(parentItem[1] + unit)) {
    if (changes.length) editor.transaction({ changes });
    return true;
  }

  for (let line = from.line; line < editor.lineCount(); line++) {
    const text = editor.getLine(line);
    if (line > from.line && text.trim() && columns(text.match(/^[ \t]*/)?.[0] ?? "") <= width) break;
    if (text.trim()) changes.push({ from: { line, ch: 0 }, text: unit });
  }
  editor.transaction({ changes });
  return true;
}

function trimCopyBoxPaste(event: ClipboardEvent, view: EditorView): boolean {
  const clipboard = event.clipboardData;
  if (event.defaultPrevented || !clipboard || clipboard.files.length ||
      view.state.readOnly || view.state.selection.ranges.length !== 1) {
    return false;
  }
  const pasted = clipboard.getData("text/plain");
  const text = pasted.trim();
  if (text === pasted && !/[\r\n]/.test(pasted)) return false;

  const editor = view.state.field(editorInfoField, false)?.editor;
  if (!editor) return false;
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  const box = copyBoxFenceAt(editor, from);
  if (!box || from.line <= box.opening.line || to.line >= box.closing.line || isCommentedFence(view, editor, box)) {
    return false;
  }

  // Continue the original Markdown containers on every new line.
  const prefix = editor.getLine(box.opening.line).slice(0, box.opening.ch)
    .replace(/(?:[-+*]|\d{1,9}[.)])(?=[ \t])/g, marker => " ".repeat(marker.length));
  if (text === pasted && !prefix) return false;
  const firstLine = editor.getLine(from.line);
  const contentStart = firstLine.startsWith(prefix) ? prefix.length : 0;
  if (from.line === to.line && to.ch < contentStart) return false;
  if (!text) return true;
  const start = { line: from.line, ch: Math.max(from.ch, contentStart) };
  const before = firstLine.slice(0, start.ch);
  const missingPrefix = !firstLine.trim() && prefix.startsWith(before) ? prefix.slice(before.length) : "";
  const insert = missingPrefix + text.replace(LINE_ENDING, "\n" + prefix);
  const offset = editor.posToOffset(start);
  view.dispatch({
    changes: { from: offset, to: editor.posToOffset(to), insert },
    selection: { anchor: offset + insert.length },
    userEvent: "input.paste",
    scrollIntoView: true,
  });
  return true;
}

// The list item that a line directly continues, without a blank line between them.
function adjacentListItem(editor: Editor, line: number): RegExpExecArray | null {
  for (let index = line - 1; index >= 0; index--) {
    const previous = editor.getLine(index);
    const item = LIST_START.exec(previous);
    if (item) return item;
    if (!/^[ \t]+\S/.test(previous)) break;
  }
  return null;
}

function listContinuationIndent(editor: Editor, line: number, indent: string): string {
  const width = columns(indent);
  if (width === 0) {
    // A fence at the left edge would end the list right above it.
    const item = adjacentListItem(editor, line);
    return item ? " ".repeat(columns(item[0])) : "";
  }

  for (let index = line - 1; index >= 0; index--) {
    const previous = editor.getLine(index);
    if (!previous.trim()) continue;

    const item = LIST_START.exec(previous);
    if (item && columns(item[1]) < width && columns(item[0]) <= width) {
      const contentWidth = columns(item[0]);
      // A fence may be indented up to three columns relative to the list item.
      return width < contentWidth + 4 ? indent : " ".repeat(contentWidth);
    }
    if (columns(previous.match(/^[ \t]*/)?.[0] ?? "") < width) break;
  }

  return width < 4 ? indent : "";
}

function insertCopyBox(editor: Editor, text: string, level: number, exclude: boolean): void {
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  const original = editor.getLine(from.line);
  const before = original.slice(0, from.ch);
  const after = editor.getLine(to.line).slice(to.ch);
  const list = LIST_START.exec(before);
  const addListSpace = list && !/[ \t]$/.test(list[0]) ? " " : "";
  const selected = editor.somethingSelected();
  const leading = before.match(/^[ \t]*/)?.[0] ?? "";
  const indent = list
    ? " ".repeat(columns(list[0] + addListSpace))
    : listContinuationIndent(editor, from.line, leading);

  let replaceFrom = from;
  let replaceTo = to;
  let openingPrefix = "\n" + indent;
  let closingSuffix = after ? "\n" + indent : "";

  if (before === leading) {
    // Replace the opening line's indentation with the fence's indentation.
    replaceFrom = { line: from.line, ch: 0 };
    openingPrefix = indent;
    if (from.line === to.line && !original.trim() && !selected) {
      replaceTo = { line: to.line, ch: original.length };
      closingSuffix = "";
    } else if (after.startsWith(" ") || after.startsWith("\t")) {
      closingSuffix = "\n";
    }
  } else if (list && before === list[0] && (selected || !after.trim())) {
    openingPrefix = addListSpace;
  }
  if (!closingSuffix && to.line === editor.lineCount() - 1) {
    // Leave a cursor position outside the fence in Live Preview.
    closingSuffix = "\n";
  }

  // The fence must be longer than any run of backticks in the payload.
  let fenceWidth = 3;
  for (const match of text.matchAll(/`+/g)) fenceWidth = Math.max(fenceWidth, match[0].length + 1);
  const fence = "`".repeat(fenceWidth);
  const { lines, info } = encodeLineEndings(text);
  const body = lines.map(line => indent + line).join("\n");
  const options = " indent=" + level + info + (exclude ? " exclude" : "");
  const replacement = openingPrefix + fence + "copybox" + options + "\n" + body +
    "\n" + indent + fence + closingSuffix;

  editor.replaceRange(replacement, replaceFrom, replaceTo);
  const firstContentLine = from.line + (openingPrefix.startsWith("\n") ? 2 : 1);
  editor.setCursor({ line: firstContentLine, ch: indent.length });
  editor.focus();
}

// ---- Editing a note's source from reading view ----

interface SourceBox {
  opening: number;
  closing: number;
  match: RegExpExecArray;
}

function splitSource(data: string): { lines: string[]; eol: string } {
  return { lines: data.split(/\r\n|\r|\n/), eol: data.includes("\r\n") ? "\r\n" : "\n" };
}

// The Markdown containers that every line of a box repeats, without list markers.
function continuationPrefix(openingPrefix: string): string {
  return openingPrefix.replace(/(?:[-+*]|\d{1,9}[.)])(?=[ \t])/g, marker => " ".repeat(marker.length));
}

function stripContainer(line: string, prefix: string): string {
  if (line.startsWith(prefix)) return line.slice(prefix.length);
  const quotes = prefix.split(">").length - 1;
  if (!quotes) return stripIndent(line, columns(prefix));
  return line.replace(new RegExp("^(?:[ \\t]*>[ \\t]?){0," + quotes + "}"), "");
}

function sourceBoxes(lines: string[]): SourceBox[] {
  const text = lines.join("\n");
  const bodyStart = /^---[ \t]*\n(?:[^\n]*\n)*?---[ \t]*(?:\n|$)/.exec(text)?.[0].length ?? 0;
  const lineStarts = [0];
  for (const line of lines) lineStarts.push(lineStarts[lineStarts.length - 1] + line.length + 1);
  const lineAt = (offset: number) => {
    let low = 0;
    let high = lines.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (lineStarts[middle] <= offset) low = middle; else high = middle - 1;
    }
    return low;
  };

  const boxes: SourceBox[] = [];
  parser.parse(text.slice(bodyStart)).iterate({
    enter: node => {
      if (node.name !== "FencedCode") return;
      const marks = node.node.getChildren("CodeMark");
      if (marks.length !== 2) return false;
      const opening = lineAt(marks[0].from + bodyStart);
      const match = FENCE_START.exec(lines[opening]);
      if (!match || lineStarts[opening] + match[1].length !== marks[0].from + bodyStart) return false;
      boxes.push({ opening, closing: lineAt(marks[1].from + bodyStart), match });
      return false;
    },
  });
  return boxes;
}

function boxText(lines: string[], box: SourceBox): string {
  const prefix = continuationPrefix(box.match[1]);
  return lines.slice(box.opening + 1, box.closing).map(line => stripContainer(line, prefix)).join("\n");
}

function fenceFromLine(lines: string[], line: number): SourceBox | null {
  const match = FENCE_START.exec(lines[line] ?? "");
  if (!match) return null;
  for (let index = line + 1; index < lines.length; index++) {
    const closing = /^[ \t>]*(`{3,}|~{3,})[ \t]*$/.exec(lines[index]);
    if (closing && closing[1][0] === match[2][0] && closing[1].length >= match[2].length) {
      return { opening: line, closing: index, match };
    }
  }
  return null;
}

// Reading view and the source can differ in indentation and blank lines around the text.
function looseText(text: string): string {
  return text.split("\n").map(line => line.trim()).join("\n").replace(/^\n+|\n+$/g, "");
}

// Find the box that reading view rendered, even if lines above it have changed since.
// The expected line can be stale, so a box there wins only at the closest match level:
// exact text first, then text that differs only in whitespace.
function findSourceBox(lines: string[], expectedLine: number, text: string,
  boxes = sourceBoxes(lines)): SourceBox | null {
  // Reading view found a box on this line, so trust it even if CommonMark parsers differ.
  const expected = boxes.find(box => box.opening === expectedLine) ?? fenceFromLine(lines, expectedLine);
  for (const same of [(box: SourceBox) => boxText(lines, box) === text,
    (box: SourceBox) => looseText(boxText(lines, box)) === looseText(text)]) {
    if (expected && same(expected)) return expected;
    const found = boxes.filter(same);
    if (found.length === 1) return found[0];
    // Several boxes match equally well, so guessing could change the wrong one.
    if (found.length > 1) return null;
  }
  return null;
}

function fenceFor(text: string, char: string, minimum: number): string {
  let width = Math.max(3, minimum);
  for (const run of text.match(char === "`" ? /`+/g : /~+/g) ?? []) width = Math.max(width, run.length + 1);
  return char.repeat(width);
}

function replaceBoxText(lines: string[], box: SourceBox, text: string, info = box.match[3]): void {
  const [, openingPrefix, oldFence] = box.match;
  const prefix = continuationPrefix(openingPrefix);
  const fence = fenceFor(text, oldFence[0], oldFence.length);
  // A textarea always uses LF, so the stored line endings no longer apply.
  const options = editFenceAttributes(info, attributes => attributes.replace(/[ \t]+eol=\S*/g, ""));
  const closing = lines[box.closing].replace(/(`{3,}|~{3,})/, fence);
  const body = text.split("\n").map(line => prefix + line);
  lines.splice(box.opening, box.closing - box.opening + 1,
    openingPrefix + fence + "copybox" + options, ...body, closing);
}

function deleteBox(lines: string[], box: SourceBox): void {
  let count = box.closing - box.opening + 1;
  const before = lines[box.opening - 1];
  const after = lines[box.closing + 1];
  // Do not leave two blank lines where the box was.
  if ((before === undefined || !before.trim()) && after !== undefined && !after.trim()) count++;
  // A box that starts on a list item line keeps the list item.
  const item = LIST_START.exec(lines[box.opening]);
  if (item && box.match[1].length >= item[0].length) {
    lines.splice(box.opening, count, box.match[1].replace(/[ \t]+$/, ""));
  } else {
    lines.splice(box.opening, count);
  }
}

function setOpeningInfo(lines: string[], box: SourceBox, info: string): void {
  const [, openingPrefix, fence] = box.match;
  lines[box.opening] = openingPrefix + fence + "copybox" + info;
}

function boxLines(draft: BoxDraft, indent: string, level: number, exclude: boolean): string[] {
  const { text } = draft;
  const fence = fenceFor(text, "`", 3);
  const options = " indent=" + level + (exclude ? " exclude" : "") + presetOption(draft.preset) +
    titleOptions(draft.title);
  return [indent + fence + "copybox" + options, ...text.split("\n").map(line => indent + line), indent + fence];
}

// Insert a box below a list item line, inside that item, or below another block.
function insertBoxAfter(lines: string[], line: number, text: BoxDraft, level: number, exclude: boolean): boolean {
  if (line < 0 || line >= lines.length) return false;
  const item = LIST_START.exec(lines[line]);
  if (item) {
    // Skip the rest of the item's paragraph.
    let end = line;
    while (end + 1 < lines.length && lines[end + 1].trim() && !LIST_START.test(lines[end + 1]) &&
      !/^[ \t>]*(`{3,}|~{3,})/.test(lines[end + 1])) end++;
    // Keep the item's own tabs or spaces and align with the item text.
    const indent = item[1] + " ".repeat(columns(item[0]) - columns(item[1]));
    lines.splice(end + 1, 0, ...boxLines(text, indent, level, exclude));
    return true;
  }
  if (/^[ \t]*>/.test(lines[line])) return false;
  const box = boxLines(text, "", level, exclude);
  const needsBlank = lines[line].trim() !== "";
  lines.splice(line + 1, 0, ...(needsBlank ? ["", ...box] : box));
  return true;
}

// Replace only the changed part, so the editor keeps its undo history and scroll position.
function replaceChangedText(editor: Editor, before: string, after: string): void {
  if (before === after) return;
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let end = 0;
  while (end < before.length - start && end < after.length - start &&
    before[before.length - 1 - end] === after[after.length - 1 - end]) end++;
  editor.replaceRange(after.slice(start, after.length - end),
    editor.offsetToPos(start), editor.offsetToPos(before.length - end));
}

// Edits the title and the text of a box in one dialog.
class CopyBoxTextModal extends Modal {
  private textarea!: HTMLTextAreaElement;
  private draft: BoxDraft;

  constructor(app: App, private readonly heading: string, initial: BoxDraft,
    private readonly onSubmit: (draft: BoxDraft) => void, private readonly settings: CopyBoxSettings) {
    super(app);
    this.draft = { ...initial };
  }

  onOpen(): void {
    this.setTitle(this.heading);
    new Setting(this.contentEl).setName("タイトル")
      .setDesc("入力すると本文の上に表示します。空欄ならタイトルを表示しません。")
      .addText(input => {
        input.setPlaceholder("なし").setValue(this.draft.title)
          .onChange(value => { this.draft.title = value; });
        input.inputEl.addClass("copy-box-title-input");
      });
    this.addPresetPicker();
    const label = this.contentEl.createDiv({ cls: "copy-box-editor-label" });
    label.createSpan({ text: "本文" });
    this.textarea = this.contentEl.createEl("textarea", { cls: "copy-box-editor" });
    const separator = this.settings.separator;
    if (separator) {
      // Puts the separator at the cursor, so it need not be remembered or typed.
      const insert = label.createEl("button", {
        cls: "copy-box-insert-separator", text: "区切り記号 " + separator + " を挿入",
        attr: { type: "button" },
      });
      setTooltip(insert, "カーソル位置に区切り記号を入れます。区切った部分ごとにクリックでコピーできます。");
      insert.addEventListener("mousedown", event => event.preventDefault());
      insert.addEventListener("click", () => this.insertSeparator());
    }
    this.textarea.value = this.draft.text;
    this.textarea.rows = Math.min(12, Math.max(3, this.draft.text.split("\n").length + 1));
    this.textarea.spellcheck = false;
    this.scope.register(["Mod"], "Enter", () => {
      this.submit();
      return false;
    });
    new Setting(this.contentEl)
      .setDesc("Ctrl/Cmd + Enter で保存")
      .addButton(button => button.setButtonText("キャンセル").onClick(() => this.close()))
      .addButton(button => button.setButtonText("保存").setCta().onClick(() => this.submit()));
    window.setTimeout(() => this.textarea.focus());
  }

  // Sample boxes in each design, chosen by click or arrow keys like radio buttons.
  private addPresetPicker(): void {
    new Setting(this.contentEl).setName("デザイン")
      .setDesc("このボックスだけに使うプリセットです。「共通設定」なら設定画面のデザインに従います。")
      .settingEl.addClass("copy-box-preset-heading");
    const group = this.contentEl.createDiv({
      cls: "copy-box-preset-picker", attr: { role: "radiogroup", "aria-label": "デザイン" },
    });
    const choices: { value: string; label: string }[] = [
      { value: "", label: "共通設定" },
      ...Object.entries(PRESETS).map(([value, preset]) => ({ value, label: preset.name.replace(/（.*$/, "") })),
    ];
    const options = choices.map(choice => {
      const option = group.createDiv({ cls: "copy-box-preset-option", attr: { role: "radio" } });
      const sample = option.createDiv({ cls: "copy-box copy-box-preset-sample" });
      applyBoxStyle(sample, boxSettings(this.settings, presetOption(choice.value)));
      sample.createDiv({ text: "Aa コピー" });
      option.createDiv({ cls: "copy-box-preset-label", text: choice.label });
      return option;
    });
    const select = (index: number, focus = false) => {
      this.draft.preset = choices[index].value;
      options.forEach((option, i) => {
        option.toggleClass("is-selected", i === index);
        option.setAttribute("aria-checked", String(i === index));
        option.tabIndex = i === index ? 0 : -1;
      });
      if (focus) options[index].focus();
    };
    options.forEach((option, index) => {
      option.addEventListener("click", () => select(index));
      option.addEventListener("keydown", event => {
        const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1
          : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
        if (step) {
          event.preventDefault();
          select((index + step + options.length) % options.length, true);
        } else if (event.key === " ") {
          event.preventDefault();
          select(index);
        }
      });
    });
    select(Math.max(0, choices.findIndex(choice => choice.value === this.draft.preset)));
  }

  private insertSeparator(): void {
    const textarea = this.textarea;
    textarea.focus();
    // insertText keeps the change in the textarea's undo history.
    const separator = this.settings.separator;
    if (!textarea.ownerDocument.execCommand("insertText", false, separator)) {
      textarea.setRangeText(separator, textarea.selectionStart, textarea.selectionEnd, "end");
    }
  }

  private submit(): void {
    this.close();
    this.onSubmit({ ...this.draft, text: this.textarea.value });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

class CopyBoxDeleteModal extends Modal {
  constructor(app: App, private readonly text: string, private readonly onConfirm: () => void) {
    super(app);
  }

  onOpen(): void {
    this.setTitle("Copy Box を削除");
    this.contentEl.createEl("p", { text: "このボックスをノートから削除しますか？" });
    if (this.text) this.contentEl.createDiv({ cls: "copy-box-delete-preview", text: this.text });
    new Setting(this.contentEl)
      .addButton(button => button.setButtonText("キャンセル").onClick(() => this.close()))
      .addButton(button => button.setButtonText("削除").setWarning().onClick(() => {
        this.close();
        this.onConfirm();
      }));
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

class CopyBoxRender extends MarkdownRenderChild {
  private box!: HTMLDivElement;
  private button!: CopyButton;
  private title!: HTMLDivElement;
  private content!: HTMLDivElement;
  private expandButtons: HTMLButtonElement[] = [];
  private expanded = false;
  private renderedKey: string | null = null;

  constructor(
    containerEl: HTMLElement,
    private readonly plugin: CopyBoxPlugin,
    readonly text: string,
    private info: string,
    readonly sourcePath: string,
    readonly relativeLine: number,
    // Reading view gives the source line; Live Preview finds it in the editor.
    readonly sourceLine?: () => number | null,
    readonly live = false,
  ) {
    super(containerEl);
  }

  onload(): void {
    this.box = this.containerEl.createDiv({ cls: "copy-box" });
    this.box.style.setProperty("--copy-box-indent-level", String(indentLevel(this.info)));
    // Only the lines beside the controls wrap early; the rest use the full width.
    this.box.createDiv({ cls: "copy-box-control-spacer", attr: { "aria-hidden": "true" } });
    // A titled box shows the title and the controls in a header row.
    // Without a title the header takes no space and the controls float in the corner.
    const header = this.box.createDiv({ cls: "copy-box-header" });
    this.title = header.createDiv({ cls: "copy-box-title" });

    // Controls from left to right: copy, more. Editing is in the more menu, away from copy. Only boxes from a note can change it.
    const controls = header.createDiv({ cls: "copy-box-controls" });
    const editable = this.live || this.sourceLine !== undefined;
    this.button = new CopyButton(controls, "copy-box-copy-button", "テキストをコピー");
    if (editable) {
      const more = createIconButton(controls, "copy-box-menu-button", "more-horizontal", "ボックスの操作");
      const showMenu = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        this.plugin.showBoxMenu(event, this);
      };
      this.registerDomEvent(more, "click", showMenu);
      this.registerDomEvent(this.box, "contextmenu", showMenu);
    }
    this.box.style.setProperty("--copy-box-control-count", String(controls.childElementCount));

    // Long text shows only its first lines until the box is expanded.
    // Offer the toggle above and below the text, so a long box needs no scrolling to fold.
    // The body holds the text below the header, so the accent line can stay beside it.
    const body = this.box.createDiv({ cls: "copy-box-body" });
    const top = body.createEl("button", { cls: "copy-box-expand copy-box-expand-top", attr: { type: "button" } });
    this.content = body.createDiv({ cls: "copy-box-text" });
    const bottom = body.createEl("button", { cls: "copy-box-expand", attr: { type: "button" } });
    this.expandButtons = [top, bottom];
    for (const button of this.expandButtons) {
      button.hidden = true;
      this.registerDomEvent(button, "click", event => {
        event.stopPropagation();
        this.expanded = !this.expanded;
        this.updateCollapse();
        // After folding from the bottom, bring the start of the box back into view.
        if (!this.expanded) this.box.scrollIntoView({ block: "nearest" });
      });
    }
    const view = this.containerEl.ownerDocument.defaultView;
    if (view) {
      const observer = new view.ResizeObserver(() => this.updateCollapse());
      observer.observe(this.content);
      this.register(() => observer.disconnect());
    }

    this.registerDomEvent(this.button.el, "click", event => {
      event.stopPropagation();
      void this.copy();
    });
    this.registerDomEvent(this.box, "click", () => {
      if (!this.plugin.settings.clickToCopy || this.selectingText()) return;
      void this.copy();
    });

    this.plugin.rendered.add(this);
    this.applySettings();
    // Reading view can draw a box with stale or missing fence options: read them from the note.
    if (!this.live && this.sourceLine) void this.plugin.syncReadingBox(this);
    this.alignOutsideList();
  }

  // The box position depends only on its indent level, not on the list it is in.
  // Reading view nests it in <li>, so cancel the list indentation there.
  private alignOutsideList(): void {
    const view = this.containerEl.ownerDocument.defaultView;
    if (!view || !this.containerEl.parentElement?.closest("li")) return;
    const align = () => {
      let list = this.containerEl.parentElement?.closest("ul, ol");
      while (list?.parentElement?.closest("ul, ol")) list = list.parentElement.closest("ul, ol");
      const edge = list?.parentElement;
      if (!edge || !this.containerEl.isConnected) return;
      const style = view.getComputedStyle(this.containerEl);
      const margin = parseFloat(style.marginInlineStart) || 0;
      const rtl = style.direction === "rtl";
      const box = this.containerEl.getBoundingClientRect();
      const bounds = edge.getBoundingClientRect();
      const offset = rtl ? bounds.right - (box.right + margin) : box.left - margin - bounds.left;
      this.containerEl.style.marginInlineStart = offset > 0 ? -offset + "px" : "";
    };
    const observer = new view.ResizeObserver(() => align());
    observer.observe(this.containerEl.parentElement);
    this.register(() => observer.disconnect());
  }

  onunload(): void {
    this.button?.dispose();
    this.plugin.rendered.delete(this);
    this.box?.remove();
  }

  get fenceInfo(): string {
    return this.info;
  }

  updateFenceOptions(info: string): void {
    if (info === this.info) return;
    this.info = info;
    this.box.style.setProperty("--copy-box-indent-level", String(indentLevel(info)));
    applyBoxStyle(this.box, boxSettings(this.plugin.settings, info));
    this.updateTitle();
  }

  private updateTitle(): void {
    const title = boxTitle(this.info);
    this.title.textContent = title;
    this.title.hidden = !title;
    this.box.classList.toggle("copy-box-titled", !!title);
  }

  applySettings(): void {
    applyBoxStyle(this.box, boxSettings(this.plugin.settings, this.info));
    this.renderText();
    this.updateTitle();
    this.updateCollapse();
  }

  private updateCollapse(): void {
    const lines = this.plugin.settings.collapseLines;
    const view = this.containerEl.ownerDocument.defaultView;
    if (!this.content || !view) return;
    const style = view.getComputedStyle(this.content);
    const lineHeight = parseFloat(style.lineHeight) || (parseFloat(style.fontSize) || 16) * 1.5;
    // Count wrapped lines too, and do not hide just one or two lines.
    const overflowing = lines > 0 && this.content.scrollHeight > lineHeight * (lines + 2);
    const collapsed = overflowing && !this.expanded;
    this.content.style.setProperty("--copy-box-collapse-lines", String(lines));
    if (this.content.classList.contains("copy-box-collapsed") !== collapsed) {
      this.content.classList.toggle("copy-box-collapsed", collapsed);
    }
    const label = this.expanded ? "折りたたむ" : "すべて表示（" + this.text.split("\n").length + " 行）";
    for (const button of this.expandButtons) {
      button.hidden = !overflowing;
      if (button.textContent !== label) {
        button.textContent = label;
        button.setAttribute("aria-expanded", String(this.expanded));
      }
    }
  }

  // Lines with the separator show each part as a button that copies only that part.
  private renderText(): void {
    const { separator, markdown: markdownSetting } = this.plugin.settings;
    const key = separator + "\n" + markdownSetting;
    if (this.renderedKey === key) return;
    this.renderedKey = key;
    const pattern = this.text.includes(separator) ? separatorPattern(separator) : null;
    const markdown = markdownSetting && MARKDOWN_HINT.test(this.text);
    this.content.empty();
    if (!pattern && !markdown) {
      this.content.textContent = this.text;
      return;
    }
    // A split line shows its parts on rows of their own with a line between them.
    // Other lines stay together as plain text between those rows.
    let plain: string[] = [];
    const flushPlain = () => {
      if (markdown) for (const line of plain) renderMarkdownLine(this.content, line);
      else if (plain.length) this.content.createDiv({ cls: "copy-box-plain", text: plain.join("\n") });
      plain = [];
    };
    for (const line of this.text.split("\n")) {
      const parts = pattern ? splitParts(line, pattern).filter(part => part) : [];
      if (parts.length < 2) {
        plain.push(line);
        continue;
      }
      flushPlain();
      const group = this.content.createDiv({ cls: "copy-box-parts" });
      parts.forEach((part, partIndex) => {
        if (partIndex > 0) group.createDiv({ cls: "copy-box-separator", attr: { "aria-hidden": "true" } });
        const segment = group.createDiv({
          cls: "copy-box-part", text: part,
          attr: { role: "button", tabindex: "0", "aria-label": "この部分をコピー: " + part },
        });
        setTooltip(segment, "この部分をコピー");
        this.registerDomEvent(segment, "click", event => {
          event.stopPropagation();
          if (this.selectingText()) return;
          void this.copyPart(segment, part);
        });
        this.registerDomEvent(segment, "keydown", event => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          event.stopPropagation();
          void this.copyPart(segment, part);
        });
      });
    }
    flushPlain();
  }

  // A drag that selects text inside the box is not a click to copy.
  private selectingText(): boolean {
    const selection = this.box.ownerDocument.getSelection();
    return !!selection && !selection.isCollapsed &&
      ((!!selection.anchorNode && this.box.contains(selection.anchorNode)) ||
       (!!selection.focusNode && this.box.contains(selection.focusNode)));
  }

  private async copyPart(segment: HTMLElement, part: string): Promise<void> {
    if (!await writeClipboard(this.box, part)) return;
    segment.removeClass("copy-box-part-copied");
    void segment.offsetWidth;
    segment.addClass("copy-box-part-copied");
    new Notice("コピーしました: " + part);
  }

  get copyText(): string {
    return restoreLineEndings(joinParts(this.text, this.plugin.settings.separator), this.info);
  }

  private async copy(): Promise<void> {
    if (!await writeClipboard(this.box, this.copyText)) return;
    this.button.showCopied();
    new Notice("コピーしました");
  }
}

export default class CopyBoxPlugin extends Plugin {
  settings: CopyBoxSettings = { ...DEFAULTS };
  readonly rendered = new Set<CopyBoxRender>();
  private readonly callouts = new CalloutCopy(this);
  private readonly previewOptions = new Map<string, string>();
  private readonly sections = new WeakMap<HTMLElement, MarkdownPostProcessorContext>();
  private saveQueue = Promise.resolve();
  // The note that each view last opened.
  private readonly openedFiles = new WeakMap<MarkdownView, TFile>();
  private stopOpening?: () => void;

  async onload(): Promise<void> {
    this.settings = migrateSettings(await this.loadData() as Partial<CopyBoxSettings> | null);

    // In reading view and rendered list sections, Obsidian has already removed
    // container indentation from the generated <code> element.
    this.registerMarkdownPostProcessor((root, context) => {
      this.sections.set(root, context);
      const blocks = root.querySelectorAll<HTMLElement>("pre > code.language-copybox");
      if (!blocks.length) return;

      const section = context.getSectionInfo(root);
      const lines = section?.text.split(LINE_ENDING);
      if (section && !this.previewOptions.has(context.sourcePath)) {
        this.previewOptions.set(context.sourcePath, fenceOptions(section.text));
      }
      for (const code of blocks) {
        const pre = code.parentElement;
        if (!pre) continue;
        const relativeLine = Number(code.dataset.line ?? 0);
        const line = lines?.[(section?.lineStart ?? 0) + relativeLine];
        const info = FENCE_START.exec(line ?? "")?.[3] ?? "";
        const source = (code.textContent ?? "").replace(/\n$/, "");

        const container = root.ownerDocument.createElement("div");
        container.className = "block-language-copybox";
        pre.replaceWith(container);
        const sourceLine = () => {
          const current = context.getSectionInfo(root);
          return current ? current.lineStart + relativeLine : null;
        };
        this.render(context, container, source, info, relativeLine, section ? sourceLine : undefined);
      }
    }, -100);

    // Live Preview also calls the code block processor directly for its widgets.
    this.registerMarkdownCodeBlockProcessor("copybox", (source, container, context) => {
      const section = context.getSectionInfo(container);
      const lines = section?.text.split(LINE_ENDING);
      const start = section?.lineStart ?? -1;
      const opening = FENCE_START.exec(lines?.[start] ?? "");
      if (opening && lines && section) {
        const raw = lines.slice(start + 1, section.lineEnd).join("\n");
        if (opening[1] && !opening[1].includes(">")) {
          const width = columns(opening[1]);
          if (raw === source) {
            source = source.split("\n").map(line => stripIndent(line, width)).join("\n");
          }
        }
      }
      this.render(context, container, source, opening?.[3] ?? "", 0, undefined, true);
    });

    this.registerMarkdownPostProcessor((root, context) => this.callouts.process(root, context));
    // At startup, notes open after the plugins load and need no second look.
    if (this.app.workspace.layoutReady) this.callouts.attachToOpenViews();
    this.register(() => this.callouts.unload());

    this.addCommand({
      id: "insert",
      name: "空のボックスを挿入",
      editorCallback: editor => this.insertBox(editor, ""),
    });
    this.addCommand({
      id: "convert-selection",
      name: "選択テキストをボックスに変換",
      editorCheckCallback: (checking, editor) => {
        if (!editor.somethingSelected()) return false;
        if (!checking) this.insertBox(editor, editor.getSelection());
        return true;
      },
    });
    this.addCommand({
      id: "insert-clipboard",
      name: "クリップボードからボックスを作成",
      editorCallback: editor => { void this.insertClipboard(editor); },
    });
    this.addCommand({
      id: "select-box",
      name: "ボックス全体を選択",
      editorCheckCallback: (checking, editor) => {
        const box = findCopyBoxFence(editor, false);
        if (!box) return false;
        if (!checking) editor.setSelection(box.opening, box.closing);
        return true;
      },
    });
    for (const step of [1, -1]) {
      this.addCommand({
        id: step === 1 ? "indent" : "outdent",
        name: step === 1 ? "ボックスを1段右に移動" : "ボックスを1段左に移動",
        editorCheckCallback: (checking, editor) => {
          const box = findCopyBoxFence(editor, false);
          if (!box) return false;
          if (!checking) changeIndent(editor, box, step);
          return true;
        },
      });
    }
    this.registerEditorExtension([
      Prec.highest(keymap.of([
        { key: "Tab", run: view => indentSelectedBox(view, 1) || indentListItemAfterBox(view, this.indentUnit()) },
        { key: "Shift-Tab", run: view => indentSelectedBox(view, -1) },
      ])),
      Prec.high(EditorView.domEventHandlers({ paste: trimCopyBoxPaste })),
      EditorView.updateListener.of(update => {
        if (update.docChanged) this.queueClosingRepair(update);
        if (update.docChanged || update.selectionSet || update.viewportChanged) {
          this.syncLiveOptions(update.view);
        }
      }),
    ]);

    // Reading view can reuse the same rendered HTML when only fence options change.
    this.registerEvent(this.app.workspace.on("editor-change", (editor, info) => {
      if (info instanceof MarkdownView && fenceOptions(info.data) !== fenceOptions(editor.getValue())) {
        info.previewMode.rerender(true);
      }
    }));
    this.registerEvent(this.app.metadataCache.on("changed", (file, markdown) => {
      // Reading view can keep its boxes when the note changes: give them the new options.
      for (const box of this.rendered) {
        if (!box.live && box.sourceLine && box.sourcePath === file.path) this.applyReadingOptions(box, markdown);
      }
      const previous = this.previewOptions.get(file.path);
      if (previous === undefined) return;
      const next = fenceOptions(markdown);
      if (previous === next) return;
      this.previewOptions.set(file.path, next);
      for (const { view } of this.app.workspace.getLeavesOfType("markdown")) {
        if (view instanceof MarkdownView && view.file === file && view.getMode() === "preview") {
          view.previewMode.rerender(true);
        }
      }
    }));

    // Repair notes that were broken before they were opened.
    this.registerEvent(this.app.workspace.on("file-open", file => {
      if (file) this.showBoxesOnOpen(file);
      const view = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (!view) return;
      const editor = view.editor;
      const lines: number[] = [];
      for (let line = 0; line < editor.lineCount(); line++) {
        if (LOOSE_CLOSING.test(editor.getLine(line))) lines.push(line);
      }
      if (lines.length) repairClosingFences(editor, lines);
      if (this.codeblockCustomizerEnabled()) excludeFromCodeblockCustomizer(editor);
    }));
    this.register(() => this.stopOpening?.());

    this.registerDomEvent(document, "contextmenu", event => this.readingViewMenu(event));

    this.addSettingTab(new CopyBoxSettingTab(this));
  }

  // A note can open with the cursor in a box, which shows the code of the box. Obsidian and other
  // plugins can load the text and set the cursor well after the event, so keep looking for a while,
  // but only until the user presses a key or a button outside the sidebars, where notes are opened.
  private showBoxesOnOpen(file: TFile): void {
    this.stopOpening?.();
    const documents = new Set<Document>([document]);
    this.app.workspace.iterateAllLeaves(leaf => { documents.add(leaf.view.containerEl.ownerDocument); });
    const views = new Set<MarkdownView>();
    const checked = new WeakMap<EditorView, EditorView["state"]>();
    const end = Date.now() + OPENING_TIME;

    const check = () => {
      for (const { view } of this.app.workspace.getLeavesOfType("markdown")) {
        if (!(view instanceof MarkdownView) || view.file !== file) continue;
        // Returning to a tab keeps the cursor where the user left it.
        if (this.openedFiles.get(view) !== file) {
          this.openedFiles.set(view, file);
          views.add(view);
        }
        if (!views.has(view)) continue;
        const element = view.contentEl.querySelector<HTMLElement>(".cm-editor");
        const editorView = element && EditorView.findFromDOM(element);
        if (!editorView || checked.get(editorView) === editorView.state) continue;
        checked.set(editorView, editorView.state);
        if (!editorView.state.field(editorLivePreviewField, false)) continue;
        const position = positionPastBox(view.editor);
        // Without scrolling: the top of the note stays in view.
        if (position) editorView.dispatch({ selection: { anchor: view.editor.posToOffset(position) } });
      }
      if (Date.now() >= end) this.stopOpening?.();
    };
    const timer = window.setInterval(check, 50);
    const stopOnInput = (event: Event) => {
      const target = event.target as Element | null;
      if (!target?.closest?.(".mod-left-split, .mod-right-split")) stop();
    };
    const stop = () => {
      window.clearInterval(timer);
      for (const item of documents) {
        for (const type of ["keydown", "pointerdown"]) item.removeEventListener(type, stopOnInput, true);
      }
      this.stopOpening = undefined;
    };
    for (const item of documents) {
      for (const type of ["keydown", "pointerdown"]) item.addEventListener(type, stopOnInput, true);
    }
    this.stopOpening = stop;
    check();
  }

  private queueClosingRepair(update: ViewUpdate): void {
    if (update.state.readOnly || !update.state.doc.toString().includes("copybox")) return;
    const doc = update.state.doc;
    const lines = new Set<number>();
    update.changes.iterChangedRanges((_fromA, _toA, fromB, toB) => {
      const last = doc.lineAt(toB).number;
      for (let line = doc.lineAt(fromB).number; line <= last; line++) {
        if (LOOSE_CLOSING.test(doc.line(line).text)) lines.add(line - 1);
      }
    });
    if (!lines.size) return;
    // CodeMirror does not accept a new transaction while it applies an update.
    window.setTimeout(() => {
      if (update.view.state.doc !== doc) return;
      const editor = update.view.state.field(editorInfoField, false)?.editor;
      if (editor) repairClosingFences(editor, lines);
    });
  }

  private pluginEnabled(id: string): boolean {
    const plugins = (this.app as unknown as { plugins?: { enabledPlugins?: Set<string> } }).plugins;
    return plugins?.enabledPlugins?.has(id) ?? false;
  }

  private codeblockCustomizerEnabled(): boolean {
    return this.pluginEnabled(CODEBLOCK_CUSTOMIZER);
  }

  // The original plugin adds buttons of its own to the same callouts.
  calloutCopyButtonsEnabled(): boolean {
    return this.pluginEnabled(CALLOUT_COPY_BUTTONS);
  }

  private insertBox(editor: Editor, text: string): void {
    insertCopyBox(editor, text, this.settings.defaultIndent, this.codeblockCustomizerEnabled());
  }

  indentUnit(): string {
    const vault = this.app.vault as unknown as { getConfig?: (key: string) => unknown };
    const useTab = vault.getConfig?.("useTab") ?? true;
    const tabSize = Number(vault.getConfig?.("tabSize") ?? 4);
    return useTab === false ? " ".repeat(tabSize || 4) : "\t";
  }

  // Lets the settings tab show Custom when a design setting changes by hand.
  onPresetChange?: () => void;

  updateSetting<K extends keyof CopyBoxSettings>(key: K, value: CopyBoxSettings[K]): void {
    this.settings[key] = value;
    if (DESIGN_KEYS.has(key) && this.settings.preset !== "custom") {
      this.settings.preset = "custom";
      this.onPresetChange?.();
    }
    this.saveSettings();
  }

  // Choosing a preset replaces the design settings and color overrides with its own.
  applyPreset(preset: DesignPreset): void {
    if (preset === "custom") {
      this.settings.preset = "custom";
    } else {
      Object.assign(this.settings, PRESETS[preset].settings, CLEARED_COLORS, { preset, palette: preset });
    }
    this.saveSettings();
  }

  private saveSettings(): void {
    for (const box of this.rendered) box.applySettings();
    this.callouts.applySettings();
    const snapshot = { ...this.settings };
    this.saveQueue = this.saveQueue.then(async () => {
      try {
        await this.saveData(snapshot);
      } catch {
        new Notice("Copy Box の設定を保存できませんでした。");
      }
    });
  }

  private render(context: MarkdownPostProcessorContext, container: HTMLElement, source: string,
    info: string, relativeLine = 0, sourceLine?: () => number | null, live = false): void {
    context.addChild(new CopyBoxRender(container, this, source, info, context.sourcePath, relativeLine, sourceLine, live));
  }

  showBoxMenu(event: MouseEvent, render: CopyBoxRender): void {
    new Menu()
      .addItem(item => item.setTitle("編集").setIcon("pencil").onClick(() => this.openEditModal(render)))
      .addItem(item => item.setTitle("下にボックスを追加").setIcon("plus").onClick(() => {
        this.openAddModal(draft => void this.editBox(render, (lines, box) => {
          // Keep the new box in the same list item or quote, at the same level.
          const indent = continuationPrefix(box.match[1]);
          const level = indentLevel(box.match[3]);
          lines.splice(box.closing + 1, 0, ...boxLines(draft, indent, level, this.codeblockCustomizerEnabled()));
        }));
      }))
      .addSeparator()
      .addItem(item => item.setTitle("削除").setIcon("trash-2").setWarning(true).onClick(() => {
        new CopyBoxDeleteModal(this.app, render.text, () => {
          void this.editBox(render, (lines, box) => deleteBox(lines, box));
        }).open();
      }))
      .showAtMouseEvent(event);
  }

  openEditModal(render: CopyBoxRender): void {
    const initial = { text: render.text, title: boxTitle(render.fenceInfo), preset: boxPreset(render.fenceInfo) };
    new CopyBoxTextModal(this.app, "Copy Box を編集", initial, draft => {
      let info = "";
      void this.editBox(render, (lines, box) => {
        // Compare with the title in the note, not the one the box last showed: that can be stale.
        // Leave the opening fence as it is unless the title differs.
        info = draft.title.trim() !== boxTitle(box.match[3]) ? setFenceTitle(box.match[3], draft.title) : box.match[3];
        if (draft.preset !== boxPreset(info)) info = setFencePreset(info, draft.preset);
        replaceBoxText(lines, box, draft.text, info);
      }).then(saved => {
        // Show the saved title now, even if the view keeps this box instead of drawing it again.
        if (saved) render.updateFenceOptions(info);
      });
    }, this.settings).open();
  }

  private openAddModal(onSubmit: (draft: BoxDraft) => void): void {
    new CopyBoxTextModal(this.app, "Copy Box を追加", { text: "", title: "", preset: "" }, draft => {
      if (!draft.text.trim()) return;
      onSubmit(draft);
    }, this.settings).open();
  }

  // Change the source of a rendered box: in the editor for Live Preview, in the file for reading view.
  private async editBox(render: CopyBoxRender, edit: (lines: string[], box: SourceBox) => void): Promise<boolean> {
    const apply = (lines: string[], line: number | null) => {
      const box = line === null ? null : findSourceBox(lines, line, render.text);
      if (!box) return false;
      edit(lines, box);
      return true;
    };
    if (render.containerEl.closest(".markdown-embed")) {
      new Notice("埋め込み表示のボックスは編集できません。元のノートで操作してください。");
      return false;
    }
    if (render.live) {
      const editorEl = render.containerEl.closest<HTMLElement>(".cm-editor");
      const widget = render.containerEl.closest<HTMLElement>(".cm-embed-block");
      const view = editorEl && EditorView.findFromDOM(editorEl);
      const editor = view?.state.field(editorInfoField, false)?.editor;
      if (!view || !widget || !editor) {
        new Notice("ボックスの位置を特定できませんでした。編集ビューで操作してください。");
        return false;
      }
      const line = view.state.doc.lineAt(view.posAtDOM(widget)).number - 1 + render.relativeLine;
      const before = editor.getValue();
      const lines = before.split("\n");
      if (!apply(lines, line)) {
        new Notice("ボックスの位置を特定できませんでした。ノートが変更された可能性があります。");
        return false;
      }
      replaceChangedText(editor, before, lines.join("\n"));
      return true;
    }
    const sourceLine = render.sourceLine?.() ?? null;
    if (sourceLine === null) {
      new Notice("ボックスの位置を特定できませんでした。編集ビューで操作してください。");
      return false;
    }
    return this.editSource(render.sourcePath, lines => apply(lines, sourceLine));
  }

  // Right-click on a list item or block in reading view to add a box below it.
  private readingViewMenu(event: MouseEvent): void {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    const target = event.target;
    if (target.closest(".block-language-copybox, a, input, button, img, .internal-embed, .mod-frontmatter")) return;
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    const file = view?.file;
    if (!view || !file || view.getMode() !== "preview" || !view.previewMode.containerEl.contains(target)) return;
    if (target.ownerDocument.getSelection()?.isCollapsed === false) return;

    let root: HTMLElement | null = target.closest("div");
    while (root && !this.sections.has(root)) root = root.parentElement?.closest("div") ?? null;
    const context = root && this.sections.get(root);
    const section = root && context?.getSectionInfo(root);
    if (!root || !context || !section || context.sourcePath !== file.path) return;

    const item = target.closest<HTMLElement>("li[data-line]");
    let line: number;
    if (item && root.contains(item)) {
      line = section.lineStart + Number(item.dataset.line);
    } else if (!root.querySelector("li")) {
      line = section.lineEnd;
    } else {
      return;
    }
    const expected = section.text.split(LINE_ENDING)[line];
    event.preventDefault();
    new Menu()
      .addItem(menuItem => menuItem.setTitle("この下に Copy Box を追加").setIcon("plus").onClick(() => {
        this.openAddModal(draft => void this.editSource(file.path, lines => lines[line] === expected &&
          insertBoxAfter(lines, line, draft, this.settings.defaultIndent, this.codeblockCustomizerEnabled())));
      }))
      .showAtMouseEvent(event);
  }

  private async editSource(path: string, edit: (lines: string[]) => boolean): Promise<boolean> {
    const file = this.app.vault.getFileByPath(path);
    let applied = false;
    try {
      if (!file) throw new Error("File not found");
      await this.app.vault.process(file, data => {
        const { lines, eol } = splitSource(data);
        applied = edit(lines);
        return applied ? lines.join(eol) : data;
      });
    } catch {
      new Notice("ノートを更新できませんでした。");
      return false;
    }
    if (!applied) new Notice("ボックスの位置を特定できませんでした。ノートが変更された可能性があります。");
    return applied;
  }

  async syncReadingBox(box: CopyBoxRender): Promise<void> {
    const file = this.app.vault.getFileByPath(box.sourcePath);
    if (!file) return;
    try {
      this.applyReadingOptions(box, await this.app.vault.cachedRead(file));
    } catch {
      // Keep the options the box was drawn with.
    }
  }

  private applyReadingOptions(box: CopyBoxRender, markdown: string): void {
    const lines = markdown.split(LINE_ENDING);
    const found = findSourceBox(lines, box.sourceLine?.() ?? -1, box.text);
    if (found) box.updateFenceOptions(found.match[3]);
  }

  private syncLiveOptions(view: EditorView): void {
    const path = view.state.field(editorInfoField, false)?.file?.path;
    if (!path) return;
    // CodeMirror can keep a widget when the payload stays the same.
    const doc = view.state.doc;
    let lines: string[] | null = null;
    let boxes: SourceBox[] | null = null;
    for (const box of this.rendered) {
      if (box.sourcePath !== path || !view.contentDOM.contains(box.containerEl)) continue;
      const widget = box.containerEl.closest<HTMLElement>(".cm-embed-block");
      if (!widget) continue;
      const lineNumber = doc.lineAt(view.posAtDOM(widget)).number + box.relativeLine;
      const opening = lineNumber <= doc.lines ? FENCE_START.exec(doc.line(lineNumber).text) : null;
      if (opening) {
        box.updateFenceOptions(opening[3]);
        continue;
      }
      // The widget can start on another line than its fence: find the box by its text instead.
      lines ??= doc.toString().split("\n");
      boxes ??= sourceBoxes(lines);
      const found = findSourceBox(lines, lineNumber - 1, box.text, boxes);
      if (found) box.updateFenceOptions(found.match[3]);
    }
  }

  private async insertClipboard(editor: Editor): Promise<void> {
    const current = this.app.workspace.activeEditor;
    const file = current?.file;
    const previousText = editor.getValue();
    const from = editor.posToOffset(editor.getCursor("from"));
    const to = editor.posToOffset(editor.getCursor("to"));
    let text: string;
    try {
      const ownerWindow = window.activeWindow ?? window;
      text = (await ownerWindow.navigator.clipboard.readText()).trim();
    } catch {
      new Notice("クリップボードを読み取れませんでした。");
      return;
    }
    const active = this.app.workspace.activeEditor;
    if (active?.editor !== editor || active.file !== file || editor.getValue() !== previousText ||
        editor.posToOffset(editor.getCursor("from")) !== from ||
        editor.posToOffset(editor.getCursor("to")) !== to) {
      new Notice("挿入先が変わりました。Copy Box のコマンドを再実行してください。");
      return;
    }
    if (!text) {
      new Notice("クリップボードにテキストがありません。");
      return;
    }
    this.insertBox(editor, text);
  }
}

const PREVIEW_TEXT = "\\\\server\\shared\\製造\\||item_A*01.xlsx\nhttps://example.com/parts/item_A\n品番 AB-1234_5  （コピー時は元の空白・記号を保持します）";

class CopyBoxSettingTab extends PluginSettingTab {
  private preview?: CopyBoxRender;

  constructor(private readonly plugin: CopyBoxPlugin) {
    super(plugin.app, plugin);
  }

  hide(): void {
    this.releasePreview();
    super.hide();
  }

  private releasePreview(): void {
    this.preview?.unload();
    this.preview = undefined;
    this.plugin.onPresetChange = undefined;
  }

  display(): void {
    const { containerEl } = this;
    this.releasePreview();
    containerEl.empty();

    // A real box that follows every change.
    const previewHost = containerEl.createDiv({ cls: "copy-box-settings-preview" });
    previewHost.createDiv({ cls: "copy-box-settings-preview-label", text: "プレビュー" });
    this.preview = new CopyBoxRender(previewHost.createDiv(), this.plugin, PREVIEW_TEXT, " indent=0" + titleOptions("📁 サンプルのタイトル"), "", 0);
    this.preview.load();

    new Setting(containerEl).setName("デザイン").setHeading();
    new Setting(containerEl).setName("プリセット")
      .setDesc("選ぶと、背景・アクセントライン・影・枠線・角丸と各色をプリセットの値に置き換えます。" +
        "選んだあとも個別に変更でき、その場合は Custom になります。")
      .addDropdown(dropdown => {
        for (const [key, preset] of Object.entries(PRESETS)) dropdown.addOption(key, preset.name);
        dropdown.addOption("custom", "Custom（個別設定）");
        dropdown.setValue(this.plugin.settings.preset).onChange(value => {
          this.plugin.applyPreset(value as DesignPreset);
          // Refresh the color swatches and controls with the preset values.
          if (value !== "custom") this.display();
        });
        this.plugin.onPresetChange = () => dropdown.setValue(this.plugin.settings.preset);
      });

    new Setting(containerEl).setName("背景").setHeading();
    new Setting(containerEl).setName("グラデーション背景").addToggle(toggle =>
      toggle.setValue(this.plugin.settings.gradient).onChange(value => this.plugin.updateSetting("gradient", value)));
    this.addColorSetting("gradientStart", "グラデーションの開始色");
    this.addColorSetting("gradientEnd", "グラデーションの終了色");
    new Setting(containerEl).setName("グラデーションの角度").setDesc("0〜360 度（初期値 135 度）").addSlider(slider =>
      slider.setLimits(0, 360, 5).setValue(this.plugin.settings.gradientAngle).setDynamicTooltip()
        .onChange(value => this.plugin.updateSetting("gradientAngle", value)));
    this.addColorSetting("background", "背景色", "グラデーション背景がオフのときに使います。");
    this.addColorSetting("color", "文字色");

    new Setting(containerEl).setName("アクセントライン").setHeading();
    new Setting(containerEl).setName("左側のアクセントライン").addToggle(toggle =>
      toggle.setValue(this.plugin.settings.accent).onChange(value => this.plugin.updateSetting("accent", value)));
    new Setting(containerEl).setName("ラインの色の種類").addDropdown(dropdown =>
      dropdown.addOption("solid", "単色").addOption("gradient", "グラデーション")
        .setValue(this.plugin.settings.accentGradient ? "gradient" : "solid")
        .onChange(value => this.plugin.updateSetting("accentGradient", value === "gradient")));
    this.addColorSetting("accentColor", "ラインの色", "グラデーションのときは上端の色です。");
    this.addColorSetting("accentEndColor", "ラインの終了色", "グラデーションのときの下端の色です。");
    new Setting(containerEl).setName("ラインの幅").setDesc("1〜8 px（初期値 3 px）").addSlider(slider =>
      slider.setLimits(1, 8, 1).setValue(this.plugin.settings.accentWidth).setDynamicTooltip()
        .onChange(value => this.plugin.updateSetting("accentWidth", value)));

    new Setting(containerEl).setName("影と枠線").setHeading();
    new Setting(containerEl).setName("影").addDropdown(dropdown =>
      dropdown.addOption("none", "なし").addOption("weak", "弱い").addOption("medium", "中程度")
        .addOption("strong", "強い").setValue(this.plugin.settings.shadow)
        .onChange(value => this.plugin.updateSetting("shadow", value as ShadowLevel)));
    new Setting(containerEl).setName("枠線").addToggle(toggle =>
      toggle.setValue(this.plugin.settings.border).onChange(value => this.plugin.updateSetting("border", value)));
    this.addColorSetting("borderColor", "枠線色", "枠線をオンにすると、選んだ色が適用されます。");
    new Setting(containerEl).setName("角丸").setDesc("0〜32 px").addSlider(slider =>
      slider.setLimits(0, 32, 1).setValue(this.plugin.settings.radius).setDynamicTooltip()
        .onChange(value => this.plugin.updateSetting("radius", value)));

    new Setting(containerEl).setName("文字と余白").setHeading();
    new Setting(containerEl)
      .setName("文字サイズ")
      .setDesc("8〜48 px の整数を指定できます。空欄なら本文に合わせます。")
      .addText(input => {
        input.setPlaceholder("本文と同じ").setValue(this.plugin.settings.fontSize).onChange(raw => {
          const value = raw.trim();
          const accepted = !value || (/^\d{1,2}$/.test(value) && Number(value) >= 8 && Number(value) <= 48);
          input.inputEl.toggleClass("copy-box-invalid", !accepted);
          input.inputEl.setAttribute("aria-invalid", String(!accepted));
          if (accepted) this.plugin.updateSetting("fontSize", value);
        });
      });
    new Setting(containerEl).setName("ボックス内の余白").setDesc("0〜32 px").addSlider(slider =>
      slider.setLimits(0, 32, 1).setValue(this.plugin.settings.padding).setDynamicTooltip()
        .onChange(value => this.plugin.updateSetting("padding", value)));
    new Setting(containerEl).setName("ボックス外側の上下余白").setDesc("0〜32 px").addSlider(slider =>
      slider.setLimits(0, 32, 1).setValue(this.plugin.settings.outerMargin).setDynamicTooltip()
        .onChange(value => this.plugin.updateSetting("outerMargin", value)));

    new Setting(containerEl).setName("配置と操作").setHeading();
    new Setting(containerEl).setName("1段あたりのインデント幅").setDesc("4〜64 px").addSlider(slider =>
      slider.setLimits(4, 64, 1).setValue(this.plugin.settings.indentWidth).setDynamicTooltip()
        .onChange(value => this.plugin.updateSetting("indentWidth", value)));
    new Setting(containerEl).setName("新しいボックスのインデント")
      .setDesc("コマンドで作るボックスの段数です。0〜10段。作成後は Tab / Shift+Tab で変更できます。")
      .addSlider(slider =>
        slider.setLimits(0, 10, 1).setValue(this.plugin.settings.defaultIndent).setDynamicTooltip()
          .onChange(value => this.plugin.updateSetting("defaultIndent", value)));
    new Setting(containerEl).setName("コピーアイコン").addDropdown(dropdown =>
      dropdown.addOption("always", "常に表示").addOption("hover", "マウスホバー時に表示")
        .setValue(this.plugin.settings.iconOnHover ? "hover" : "always")
        .onChange(value => this.plugin.updateSetting("iconOnHover", value === "hover")));
    new Setting(containerEl).setName("ボックス全体をクリックしてコピー").addToggle(toggle =>
      toggle.setValue(this.plugin.settings.clickToCopy)
        .onChange(value => this.plugin.updateSetting("clickToCopy", value)));
    new Setting(containerEl).setName("分割コピーの区切り記号")
      .setDesc("本文の行をこの記号で区切ると、区切った部分ごとにクリックでコピーできます。" +
        "コピーボタンでは区切り記号（前後の空白を含む）を除いた全体をコピーします。空欄で分割しません。")
      .addText(input => input.setPlaceholder("分割しない").setValue(this.plugin.settings.separator)
        .onChange(value => this.plugin.updateSetting("separator", value.trim())));
    new Setting(containerEl).setName("Markdown の一部を表示に反映")
      .setDesc("**太字**、`コード`、行頭の「- 」の箇条書き、「# 」の見出しを表示に反映します。" +
        "\\ や単独の * _ はそのまま表示します。コピーする内容は書いたとおりのテキストです。")
      .addToggle(toggle => toggle.setValue(this.plugin.settings.markdown)
        .onChange(value => this.plugin.updateSetting("markdown", value)));
    new Setting(containerEl).setName("長いボックスを折りたたむ行数")
      .setDesc("この行数を超えるボックスは先頭だけを表示し、「すべて表示」で展開します。0 で折りたたみません。")
      .addSlider(slider =>
        slider.setLimits(0, 100, 1).setValue(this.plugin.settings.collapseLines).setDynamicTooltip()
          .onChange(value => this.plugin.updateSetting("collapseLines", value)));

    this.addCalloutColorSettings();
    this.addCalloutSettings();
  }

  private addCalloutColorSettings(): void {
    const { containerEl, plugin } = this;
    new Setting(containerEl).setName("コールアウトの色").setHeading();
    this.addColorSetting("calloutColor", "コールアウトの色",
      "タイトルとアイコンをこの色に、背景をこの色の薄い色にします。コピー機能がオフでも適用されます。");
    new Setting(containerEl).setName("色を変える種類")
      .setDesc("カンマまたは「、」で区切ります。例えば note とすると、note だけ色を変えます。空欄ならすべてが対象です。")
      .addText(input => input.setPlaceholder("すべて").setValue(plugin.settings.calloutColorTypes)
        .onChange(value => plugin.updateSetting("calloutColorTypes", value)));
  }

  private addCalloutSettings(): void {
    const { containerEl, plugin } = this;
    const heading = new Setting(containerEl).setName("コールアウトのコピー").setHeading();
    if (plugin.calloutCopyButtonsEnabled()) {
      heading.setDesc("Callout Copy Buttons プラグインも有効になっています。" +
        "ボタンが二重に表示されるため、どちらか一方を無効にしてください。");
    }
    new Setting(containerEl).setName("コールアウトのコピー機能")
      .setDesc("コールアウトの右上にコピーボタンを表示します。入れ子のコールアウトにもそれぞれ表示します。")
      .addToggle(toggle => toggle.setValue(plugin.settings.calloutEnabled)
        .onChange(value => plugin.updateSetting("calloutEnabled", value)));
    new Setting(containerEl).setName("コピー形式")
      .setDesc("「本文のみ」「タイトルと本文」は > と [!種類] を除き、リンクや表などの書き方はそのままコピーします。" +
        "「プレーンテキスト」は記法を除いた本文の文字だけをコピーします。")
      .addDropdown(dropdown => dropdown.addOptions(CALLOUT_FORMATS).setValue(plugin.settings.calloutFormat)
        .onChange(value => plugin.updateSetting("calloutFormat", value as CalloutFormat)));
    new Setting(containerEl).setName("ボタンの表示方法")
      .setDesc("「マウスホバー時のみ表示」でも、ホバーできない端末では常に表示します。")
      .addDropdown(dropdown => dropdown.addOption("always", "常に表示").addOption("hover", "マウスホバー時のみ表示")
        .addOption("hidden", "非表示").setValue(plugin.settings.calloutVisibility)
        .onChange(value => plugin.updateSetting("calloutVisibility", value as CalloutButtonVisibility)));
    new Setting(containerEl).setName("ボタンの内容").addDropdown(dropdown =>
      dropdown.addOption("icon", "アイコンのみ").addOption("icon-text", "アイコン＋「コピー」の文字")
        .setValue(plugin.settings.calloutButtonStyle)
        .onChange(value => plugin.updateSetting("calloutButtonStyle", value as CalloutButtonStyle)));
    new Setting(containerEl).setName("コピー成功時のチェックマーク")
      .setDesc("コピーに成功すると、アイコンを約 1.5 秒間チェックマークに変えます。")
      .addToggle(toggle => toggle.setValue(plugin.settings.calloutCheckmark)
        .onChange(value => plugin.updateSetting("calloutCheckmark", value)));
    new Setting(containerEl).setName("コピー完了通知")
      .setDesc("コピーに成功すると「コピーしました」と通知します。オフにしても、失敗したときは通知します。")
      .addToggle(toggle => toggle.setValue(plugin.settings.calloutNotice)
        .onChange(value => plugin.updateSetting("calloutNotice", value)));
    new Setting(containerEl).setName("対象コールアウトの種類").addDropdown(dropdown =>
      dropdown.addOption("all", "すべて").addOption("include", "指定した種類のみ").addOption("exclude", "指定した種類を除く")
        .setValue(plugin.settings.calloutTypeFilter)
        .onChange(value => plugin.updateSetting("calloutTypeFilter", value as CalloutTypeFilter)));
    new Setting(containerEl).setName("種類の指定")
      .setDesc("カンマまたは「、」で区切ります。カスタムの種類も指定できます。" +
        "tip と hint のような標準の別名は同じ種類として扱います。空欄ならすべてが対象です。")
      .addText(input => input.setPlaceholder("note, tip, my-callout").setValue(plugin.settings.calloutTypes)
        .onChange(value => plugin.updateSetting("calloutTypes", value)));
  }

  private addColorSetting(key: BoxColorSetting | "calloutColor", name: string, description = "色見本をクリックして色を選びます。"): void {
    const setting = new Setting(this.containerEl).setName(name).setDesc(description);
    let picker: ColorComponent;
    let reset: ButtonComponent;
    let updatingSwatch = false;
    setting.addColorPicker(component => {
      picker = component.setValueRgb(this.readSwatchColor(key)).onChange(value => {
        if (updatingSwatch) return;
        this.plugin.updateSetting(key, value);
        reset.setDisabled(false);
      });
      setting.controlEl.querySelector('input[type="color"]')?.setAttribute("aria-label", name);
    }).addButton(button => {
      reset = button.setButtonText("既定に戻す")
        .setTooltip(name + (key === "calloutColor" ? "をテーマの色に戻す" : "をプリセット・テーマの色に戻す"))
        .setDisabled(!this.plugin.settings[key]).onClick(() => {
          this.plugin.updateSetting(key, "");
          updatingSwatch = true;
          picker.setValueRgb(this.readSwatchColor(key));
          updatingSwatch = false;
          reset.setDisabled(true);
        });
    });
  }

  // The color in use now: the setting, or the preset or theme color it falls back to.
  private currentColor(key: BoxColorSetting | "calloutColor"): string | undefined {
    if (key === "calloutColor" && this.plugin.settings.calloutColor) return this.plugin.settings.calloutColor;
    const isCallout = key === "calloutColor";
    const sample = this.containerEl.createDiv({
      cls: isCallout ? "callout" : "copy-box", attr: { hidden: "", ...isCallout && { "data-callout": "note" } },
    });
    if (!isCallout) applyBoxStyle(sample, this.plugin.settings);
    const color = this.containerEl.ownerDocument.defaultView?.getComputedStyle(sample)
      .getPropertyValue(isCallout ? "--callout-color" : COLOR_VARIABLES[key][1]).trim();
    sample.remove();
    // Older themes still give the callout color as "r, g, b".
    return color && /^\d/.test(color) ? "rgb(" + color + ")" : color;
  }

  private readSwatchColor(key: BoxColorSetting | "calloutColor"): RGB {
    const doc = this.containerEl.ownerDocument;
    const color = this.currentColor(key);

    // A native color picker takes RGB. Resolve existing CSS colors in the current theme.
    const canvas = doc.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context || !color) return { r: 0, g: 0, b: 0 };
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return { r, g, b };
  }
}
