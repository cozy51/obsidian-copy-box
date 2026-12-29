import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { JSDOM } from "jsdom";
import type { MarkdownPostProcessorContext } from "obsidian";
import { renderedText } from "../callout-text";
import { CALLOUT_DEFAULTS, CalloutCopy, type CalloutSettings } from "../callouts";
import type CopyBoxPlugin from "../main";
import { type Component, installDomHelpers, notices } from "./obsidian-stub";

const callout = (type: string, title: string, content: string) =>
  `<div class="callout" data-callout="${type}" data-callout-fold=""><div class="callout-title">` +
  `<div class="callout-icon"><svg></svg></div><div class="callout-title-inner">${title}</div>` +
  `<div class="callout-fold"></div></div><div class="callout-content">${content}</div></div>`;
const SOURCE = "前\n\n> [!note] 外\n> **本文**\n> > [!tip] 中\n> > 内側";
const HTML = callout("note", "外", "<p><strong>本文</strong></p>" + callout("tip", "中", "<p>内側</p>"));

let dom: JSDOM;
let root: HTMLElement;
let children: Component[];
let copied: string[];
let settings: CalloutSettings;
let callouts: CalloutCopy;
let context: MarkdownPostProcessorContext;
const buttons = () => Array.from(root.querySelectorAll<HTMLButtonElement>(".copy-box-callout-controls > button"));
const press = async (button: HTMLButtonElement) => {
  button.click();
  await new Promise(resolve => setTimeout(resolve));
};

beforeEach(() => {
  dom = new JSDOM("<body><div></div></body>");
  installDomHelpers(dom.window as unknown as Window & typeof globalThis);
  copied = [];
  Object.defineProperty(dom.window.navigator, "clipboard",
    { value: { writeText: async (text: string) => { copied.push(text); } }, configurable: true });
  notices.length = 0;
  root = dom.window.document.querySelector("div") as HTMLElement;
  root.innerHTML = HTML;
  children = [];
  settings = { ...CALLOUT_DEFAULTS };
  callouts = new CalloutCopy({ settings, rendered: new Set() } as unknown as CopyBoxPlugin);
  context = {
    addChild: (child: Component) => { children.push(child); child.load(); },
    getSectionInfo: () => ({ text: SOURCE, lineStart: 2, lineEnd: 5 }),
  } as unknown as MarkdownPostProcessorContext;
});

test("adds one button to every callout, even when a section is processed twice", () => {
  callouts.process(root, context);
  callouts.process(root, context);
  assert.equal(buttons().length, 2);
  assert.equal(callouts.controls.size, 2);
});

test("copies each callout in the selected format", async () => {
  callouts.process(root, context);
  for (const format of ["body", "title-body", "markdown", "plain"] as const) {
    settings.calloutFormat = format;
    for (const button of buttons()) await press(button);
  }
  assert.deepEqual(copied, [
    "**本文**\n> [!tip] 中\n> 内側", "内側",
    "外\n**本文**\n> [!tip] 中\n> 内側", "中\n内側",
    "> [!note] 外\n> **本文**\n> > [!tip] 中\n> > 内側", "> [!tip] 中\n> 内側",
    "本文\n\n中\n\n内側", "内側",
  ]);
});

test("a click does not reach the title, which folds the callout", async () => {
  callouts.process(root, context);
  let folded = 0;
  root.querySelector(".callout-title")?.addEventListener("click", () => folded++);
  await press(buttons()[0]);
  assert.equal(folded, 0);
});

test("settings decide on the check mark, the notice, the text and the visibility", async () => {
  callouts.process(root, context);
  await press(buttons()[0]);
  assert.ok(buttons()[0].classList.contains("copy-box-copied"));
  assert.deepEqual(notices, ["コピーしました"]);

  Object.assign(settings, { calloutCheckmark: false, calloutNotice: false, calloutVisibility: "hover", calloutButtonStyle: "icon-text" });
  callouts.applySettings();
  await press(buttons()[1]);
  assert.ok(!buttons()[1].classList.contains("copy-box-copied"));
  assert.equal(notices.length, 1);
  assert.equal(buttons()[1].dataset.text, "コピー");
  assert.ok(buttons()[1].parentElement?.classList.contains("copy-box-callout-hover"));

  for (const change of [{ calloutVisibility: "hidden" }, { calloutVisibility: "always", calloutEnabled: false }] as const) {
    Object.assign(settings, change);
    callouts.applySettings();
    assert.equal(buttons().length, 0);
  }
  Object.assign(settings, { calloutEnabled: true, calloutTypeFilter: "include", calloutTypes: "hint" });
  callouts.applySettings();
  assert.equal(buttons().length, 1);
  assert.equal(buttons()[0].closest<HTMLElement>(".callout")?.dataset.callout, "tip");
});

test("colors the chosen callout types, even without copy buttons, and restores them", () => {
  callouts.process(root, context);
  const colors = () => Array.from(root.querySelectorAll<HTMLElement>(".callout"))
    .map(element => element.style.getPropertyValue("--callout-color"));
  assert.deepEqual(colors(), ["", ""]);
  Object.assign(settings, { calloutColor: "#b98450", calloutEnabled: false });
  callouts.applySettings();
  assert.deepEqual(colors(), ["#b98450", "#b98450"]);
  settings.calloutColorTypes = "hint";
  callouts.applySettings();
  assert.deepEqual(colors(), ["", "#b98450"]);
  settings.calloutColor = "";
  callouts.applySettings();
  assert.deepEqual(colors(), ["", ""]);
  assert.equal(root.querySelector(".copy-box-callout-colored"), null);
});

test("reports a failed copy and an empty body", async () => {
  callouts.process(root, context);
  Object.defineProperty(dom.window.navigator, "clipboard",
    { value: { writeText: async () => { throw new Error("denied"); } }, configurable: true });
  await press(buttons()[0]);
  assert.match(notices[0], /コピーできませんでした/);
  assert.ok(!buttons()[0].classList.contains("copy-box-copied"));
  settings.calloutFormat = "plain";
  root.querySelector(".callout-content")?.replaceChildren();
  await press(buttons()[0]);
  assert.match(notices[1], /本文がありません/);
});

test("removes buttons and references when a section or the plugin unloads", () => {
  callouts.process(root, context);
  children[0].unload();
  assert.equal(callouts.controls.size, 1);
  callouts.unload();
  assert.equal(callouts.controls.size, 0);
  assert.equal(root.innerHTML, HTML);
});

test("rebuilds Markdown for a callout that no note contains", async () => {
  context.getSectionInfo = () => null;
  settings.calloutFormat = "markdown";
  callouts.process(root, context);
  await press(buttons()[1]);
  assert.deepEqual(copied, ["> [!tip] 中\n> 内側"]);
});

test("plain text keeps structure but no syntax, buttons or properties", () => {
  root.innerHTML = '<p>a <strong>b</strong>\n c<br>\nd</p><ul><li>x<ul><li>y</li></ul></li></ul><ol start="3"><li><p>p</p></li><li>q</li></ol>' +
    "<table><thead><tr><th>A</th><th>B</th></tr></thead>\n<tbody><tr><td>1</td><td>2</td></tr></tbody></table>" +
    "<pre><code>if (x)\n  y();\n</code><button>copy</button></pre>" +
    '<p>式 <span class="math math-inline"><mjx-container><mjx-math data-latex="x^2">𝑥2</mjx-math></mjx-container></span>。</p>' +
    '<ul><li><input type="checkbox" class="task-list-item-checkbox" checked>done</li></ul>' +
    '<div class="metadata-container">Properties</div><div class="block-language-copybox">shown</div>';
  assert.equal(renderedText(root, element => element.classList.contains("block-language-copybox") ? "\\\\srv\\f" : undefined),
    "a b c\nd\n\nx\ny\n\n3. p\n\n4. q\n\nA\tB\n1\t2\n\nif (x)\n  y();\n\n式 x^2。\n\n☑ done\n\n\\\\srv\\f");
});
