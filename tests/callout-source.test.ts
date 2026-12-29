import assert from "node:assert/strict";
import { test } from "node:test";
import { calloutBlock, calloutMarkdown, calloutTypeEnabled, matchCallout, parseCalloutTypes, sourceCallouts } from "../callout-source";

const parse = (text: string) => sourceCallouts(text.split("\n"));

test("copies the body, the title, or the whole callout", () => {
  const [callout] = parse("> [!note]- 題名 **太字**\n>\n> 本文\n>\n> 続き\n>");
  assert.equal(callout.type, "note");
  assert.equal(calloutMarkdown(callout, "body", ""), "本文\n\n続き");
  assert.equal(calloutMarkdown(callout, "title-body", "Note"), "題名 **太字**\n本文\n\n続き");
  assert.equal(calloutMarkdown(callout, "markdown", ""), "> [!note]- 題名 **太字**\n>\n> 本文\n>\n> 続き\n>");
});

test("keeps lists, tables, code, links and formulas as written", () => {
  const body = ["- a", "  - b", "1. c", "", "| A | B |", "| --- | --- |", "| 1 | 2 |", "", "```js", "    indented();",
    "> [!fake] code", "```", "[link](https://example.com) [[page|name]]", "$$", "\\int_0^1 x\\,dx", "$$"].join("\n");
  const callouts = parse(["[!tip] T", ...body.split("\n")].map(line => ("> " + line).trimEnd()).join("\n"));
  assert.equal(callouts.length, 1);
  assert.equal(calloutMarkdown(callouts[0], "body", ""), body);
});

test("uses the default title when none is written", () => {
  const [callout] = parse("> [!WARNING]\n> x");
  assert.equal(callout.type, "warning");
  assert.equal(calloutMarkdown(callout, "title-body", "Warning"), "Warning\nx");
});

test("a title without a body has nothing to copy as body", () => {
  const [callout] = parse("> [!tip] 題名");
  assert.equal(calloutMarkdown(callout, "body", ""), "");
  assert.equal(calloutMarkdown(callout, "title-body", ""), "題名");
});

test("finds nested callouts in order, without the outer quotes", () => {
  const callouts = parse("> [!a] 1\n> x\n> > [!b|meta] 2\n> > y\n> > > [!my type] 3\n> > > z\n>\n> end");
  assert.deepEqual(callouts.map(callout => callout.type), ["a", "b", "my type"]);
  assert.equal(calloutMarkdown(callouts[1], "markdown", ""), "> [!b|meta] 2\n> y\n> > [!my type] 3\n> > z");
  assert.equal(calloutMarkdown(callouts[2], "body", ""), "z");
});

test("finds callouts in list items with spaces or tabs", () => {
  const callouts = parse("- a\n  > [!info] A\n  > x\n- b\n\t> [!question]+\n\t> y\n\n10. c\n    > [!bug] C\n    > z");
  assert.deepEqual(callouts.map(callout => calloutMarkdown(callout, "markdown", "")),
    ["> [!info] A\n> x", "> [!question]+\n> y", "> [!bug] C\n> z"]);
});

test("ignores quotes and code that are not callouts, and keeps lines without a quote mark", () => {
  assert.deepEqual(parse("> quote\n\n```\n> [!note] code\n```"), []);
  assert.equal(calloutMarkdown(parse("> [!note]\n> a\nb")[0], "body", ""), "a\nb");
});

test("matches a rendered callout by position, or by a unique type and title", () => {
  const callouts = parse("> [!a] 1\n> x\n\n> [!a] 2\n> y\n\n> [!b] 2\n> z");
  const rendered = [{ type: "a", title: "1" }, { type: "a", title: "2" }, { type: "b", title: "2" }];
  assert.equal(matchCallout(callouts, rendered, 1), callouts[1]);
  assert.equal(matchCallout(callouts, rendered.slice(1), 1), callouts[2]);
  assert.equal(matchCallout(callouts, [{ type: "a", title: "?" }], 0), null);
  assert.equal(matchCallout([callouts[0], callouts[0]], [rendered[0]], 0), null);
  assert.equal(matchCallout(callouts, rendered, -1), null);
});

test("reads the block of a deeply indented callout from the editor", () => {
  const lines = ["- a", "    > [!note] A", "    > x", "", "after"];
  assert.deepEqual(calloutBlock(line => lines[line], 1), ["> [!note] A", "> x"]);
});

test("filters callout types", () => {
  const types = parseCalloutTypes("hint、 [!My-Type], ");
  assert.deepEqual([...types], ["tip", "my-type"]);
  assert.equal(calloutTypeEnabled("important", "include", types), true);
  assert.equal(calloutTypeEnabled("note", "include", types), false);
  assert.equal(calloutTypeEnabled("my-type", "exclude", types), false);
  assert.equal(calloutTypeEnabled("note", "exclude", types), true);
  assert.equal(calloutTypeEnabled("note", "all", types), true);
  assert.equal(calloutTypeEnabled("note", "include", parseCalloutTypes(" ")), true);
});
