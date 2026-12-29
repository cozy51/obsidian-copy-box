import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { JSDOM } from "jsdom";
import { type Editor, editorLivePreviewField, type EditorPosition, MarkdownView } from "obsidian";
import CopyBoxPlugin, { positionPastBox } from "../main";

const BOX = "```copybox title=\"要約\"\n本文\n```";

function editorAt(text: string, cursor: EditorPosition, selected = false): Editor {
  const lines = text.split("\n");
  return {
    getValue: () => text,
    getLine: (line: number) => lines[line],
    lineCount: () => lines.length,
    getCursor: () => cursor,
    somethingSelected: () => selected,
    listSelections: () => [{ anchor: cursor, head: cursor }],
    posToOffset: ({ line, ch }: EditorPosition) => lines.slice(0, line).reduce((sum, item) => sum + item.length + 1, ch),
    offsetToPos: (offset: number) => {
      const before = text.slice(0, offset).split("\n");
      return { line: before.length - 1, ch: before[before.length - 1].length };
    },
  } as unknown as Editor;
}

test("moves the cursor from a box to the line after it", () => {
  assert.deepEqual(positionPastBox(editorAt(BOX + "\n\n## 見出し", { line: 0, ch: 0 })), { line: 3, ch: 0 });
  assert.deepEqual(positionPastBox(editorAt("---\na: 1\n---\n" + BOX + "\n", { line: 3, ch: 0 })), { line: 6, ch: 0 });
  assert.deepEqual(positionPastBox(editorAt("- " + BOX.replace(/\n/g, "\n  ") + "\n後", { line: 0, ch: 0 })), { line: 3, ch: 0 });
});

test("moves the cursor from anywhere in a box", () => {
  for (const cursor of [{ line: 0, ch: 5 }, { line: 1, ch: 1 }, { line: 2, ch: 0 }, { line: 2, ch: 3 }]) {
    assert.deepEqual(positionPastBox(editorAt(BOX + "\n後", cursor)), { line: 3, ch: 0 });
  }
});

test("passes boxes that directly follow each other", () => {
  assert.deepEqual(positionPastBox(editorAt(BOX + "\n" + BOX + "\n後", { line: 0, ch: 0 })), { line: 6, ch: 0 });
});

test("keeps the cursor when it is not in a box or has nowhere to go", () => {
  assert.equal(positionPastBox(editorAt(BOX + "\n後", { line: 3, ch: 0 })), null);
  assert.equal(positionPastBox(editorAt(BOX + "\n後", { line: 0, ch: 0 }, true)), null);
  assert.equal(positionPastBox(editorAt("```js\n1\n```\n後", { line: 0, ch: 0 })), null);
  assert.equal(positionPastBox(editorAt(BOX, { line: 0, ch: 0 })), null);
});

// A view whose text and cursor can arrive after the note opens, as in Obsidian.
function openView() {
  const { window } = new JSDOM("<body><div></div><aside class='mod-left-split'></aside></body>", { pretendToBeVisual: true });
  Object.assign(globalThis, { window, document: window.document, Window: window.Window, MutationObserver: window.MutationObserver });
  const contentEl = window.document.querySelector("div") as HTMLElement;
  const state = (doc: string, anchor: number) =>
    EditorState.create({ doc, selection: { anchor }, extensions: [editorLivePreviewField] });
  const cm = new EditorView({ state: state("", 0), parent: contentEl });
  // The timers of the window follow the mocked ones.
  Object.assign(window, { setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval });
  const view = Object.assign(Object.create(MarkdownView.prototype), { file: null as unknown, contentEl, containerEl: contentEl });
  Object.defineProperty(view, "editor", { get: () => {
    const { doc, selection } = cm.state;
    const line = doc.lineAt(selection.main.head);
    return editorAt(doc.toString(), { line: line.number - 1, ch: selection.main.head - line.from }, !selection.main.empty);
  } });
  const workspace = {
    getLeavesOfType: () => [{ view }],
    iterateAllLeaves: (callback: (leaf: unknown) => void) => callback({ view }),
  };
  const plugin = new (CopyBoxPlugin as unknown as new (app: unknown) => { showBoxesOnOpen(file: unknown): void })({ workspace });
  return { window, cm, view, plugin, load: (doc: string, anchor: number) => cm.setState(state(doc, anchor)) };
}

test("follows a note that loads slowly, then leaves the cursor to the user", () => {
  mock.timers.enable({ apis: ["setInterval", "Date"] });
  try {
    const { window, cm, view, plugin, load } = openView();
    const note = {};
    const text = BOX + "\n後";
    const past = BOX.length + 1;
    plugin.showBoxesOnOpen(note);
    mock.timers.tick(500);
    view.file = note;
    load(text, 0);
    mock.timers.tick(50);
    assert.equal(cm.state.selection.main.head, past);
    // A second click in the sidebar, then another plugin restores the cursor.
    window.document.querySelector("aside")?.dispatchEvent(new window.Event("pointerdown", { bubbles: true }));
    cm.dispatch({ selection: { anchor: 10 } });
    mock.timers.tick(50);
    assert.equal(cm.state.selection.main.head, past);

    window.document.dispatchEvent(new window.Event("pointerdown"));
    cm.dispatch({ selection: { anchor: 0 } });
    mock.timers.tick(100);
    assert.equal(cm.state.selection.main.head, 0);

    // Returning to the same note in this tab.
    plugin.showBoxesOnOpen(note);
    mock.timers.tick(3000);
    assert.equal(cm.state.selection.main.head, 0);

    // Another note in the same tab, until the time is over.
    const other = {};
    view.file = other;
    plugin.showBoxesOnOpen(other);
    assert.equal(cm.state.selection.main.head, past);
    mock.timers.tick(3000);
    cm.dispatch({ selection: { anchor: 0 } });
    mock.timers.tick(3000);
    assert.equal(cm.state.selection.main.head, 0);
    cm.destroy();
  } finally {
    mock.timers.reset();
  }
});
