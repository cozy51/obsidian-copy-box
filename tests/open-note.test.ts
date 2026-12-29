import assert from "node:assert/strict";
import { test } from "node:test";
import type { Editor, EditorPosition } from "obsidian";
import { positionPastBox } from "../main";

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

test("moves the cursor from the start of a box to the line after it", () => {
  assert.deepEqual(positionPastBox(editorAt(BOX + "\n\n## 見出し", { line: 0, ch: 0 })), { line: 3, ch: 0 });
  assert.deepEqual(positionPastBox(editorAt("---\na: 1\n---\n" + BOX + "\n", { line: 3, ch: 0 })), { line: 6, ch: 0 });
  assert.deepEqual(positionPastBox(editorAt("- " + BOX.replace(/\n/g, "\n  ") + "\n後", { line: 0, ch: 0 })), { line: 3, ch: 0 });
});

test("passes boxes that directly follow each other", () => {
  assert.deepEqual(positionPastBox(editorAt(BOX + "\n" + BOX + "\n後", { line: 0, ch: 0 })), { line: 6, ch: 0 });
});

test("keeps the cursor when it is not at the start of a box or has nowhere to go", () => {
  assert.equal(positionPastBox(editorAt(BOX + "\n後", { line: 1, ch: 1 })), null);
  assert.equal(positionPastBox(editorAt(BOX + "\n後", { line: 0, ch: 5 })), null);
  assert.equal(positionPastBox(editorAt(BOX + "\n後", { line: 3, ch: 0 })), null);
  assert.equal(positionPastBox(editorAt(BOX + "\n後", { line: 0, ch: 0 }, true)), null);
  assert.equal(positionPastBox(editorAt("```js\n1\n```\n後", { line: 0, ch: 0 })), null);
  assert.equal(positionPastBox(editorAt(BOX, { line: 0, ch: 0 })), null);
});
