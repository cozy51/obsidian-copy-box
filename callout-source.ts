import type { SyntaxNode } from "@lezer/common";
import { parser } from "@lezer/markdown";
import { columns, stripIndent } from "./markdown-text";

// Finds callouts in Markdown and turns them into the text to copy. Nothing here needs Obsidian.

export type CalloutFormat = "body" | "title-body" | "markdown" | "plain";
export type CalloutTypeFilter = "all" | "include" | "exclude";

export interface SourceCallout {
  type: string;
  // As written, or empty when the callout shows its default title.
  title: string;
  // The callout's own lines, without the quotes and list indentation around it.
  lines: string[];
}

const CALLOUT_HEADER = /^>[ \t]*\[!([^\]|]+)(?:\|[^\]]*)?\][+-]?[ \t]*(.*)$/;
const QUOTE_MARK = /^[ \t]*>[ \t]?/;
const LIST_MARK = /^(?:[-+*]|\d{1,9}[.)])[ \t]+/;

// Callouts in the order in which they appear, the outer one before those inside it.
// The Markdown parser tells callouts from text in code blocks that only looks like one.
export function sourceCallouts(lines: string[]): SourceCallout[] {
  const text = lines.join("\n");
  const starts: number[] = [];
  let offset = 0;
  for (const line of lines) {
    starts.push(offset);
    offset += line.length + 1;
  }
  const lineAt = (position: number) => {
    let low = 0;
    let high = lines.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (starts[middle] <= position) low = middle; else high = middle - 1;
    }
    return low;
  };

  const callouts: SourceCallout[] = [];
  parser.parse(text).iterate({
    enter: ({ name, node }) => {
      if (name !== "Blockquote") return;
      const first = lineAt(node.from);
      const header = CALLOUT_HEADER.exec(lines[first].slice(node.from - starts[first]));
      if (!header) return;

      const containers: SyntaxNode[] = [];
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.name === "Blockquote" || parent.name === "ListItem") containers.unshift(parent);
      }
      const widths = containers.map(container => container.name === "ListItem"
        ? columns(LIST_MARK.exec(text.slice(container.from, container.to))?.[0] ?? "") : null);

      const own = [header[0]];
      for (let index = first + 1; index <= lineAt(node.to); index++) {
        let line = lines[index];
        for (const width of widths) {
          if (width !== null) {
            line = stripIndent(line, width);
          } else if (QUOTE_MARK.test(line)) {
            line = line.replace(QUOTE_MARK, "");
          } else {
            // A paragraph can continue without repeating the quote marks.
            break;
          }
        }
        own.push(/^[ \t]*>/.test(line) ? line.trimStart() : line);
      }
      callouts.push({ type: header[1].trim().toLowerCase(), title: header[2].trim(), lines: own });
    },
  });
  return callouts;
}

// The source for one rendered callout. The position decides when both sides have the same callouts.
// Otherwise only a callout that is the only one with its type and title is certain enough.
export function matchCallout(callouts: SourceCallout[], rendered: { type: string; title: string }[],
  index: number): SourceCallout | null {
  const target = rendered[index];
  if (!target) return null;
  if (callouts.length === rendered.length && callouts.every((callout, i) => callout.type === rendered[i].type)) {
    return callouts[index];
  }
  const same = callouts.filter(callout => callout.type === target.type && callout.title === target.title);
  return same.length === 1 ? same[0] : null;
}

// The lines from a callout's first line to the end of its block: a quote never crosses a blank line.
// Without the list around it, a deep indentation would read as a code block, so it is removed.
export function calloutBlock(lineAt: (line: number) => string | undefined, start: number): string[] {
  const block: string[] = [];
  for (let line = start, text = lineAt(line); text?.trim(); text = lineAt(++line)) block.push(text);
  const indent = columns(/^[ \t]*/.exec(block[0] ?? "")?.[0] ?? "");
  return block.map(line => stripIndent(line, indent));
}

function trimBlankLines(lines: string[]): string {
  let start = 0;
  let end = lines.length;
  while (start < end && !lines[start].trim()) start++;
  while (end > start && !lines[end - 1].trim()) end--;
  return lines.slice(start, end).join("\n");
}

export function calloutMarkdown(callout: SourceCallout, format: Exclude<CalloutFormat, "plain">,
  defaultTitle: string): string {
  if (format === "markdown") return callout.lines.join("\n");
  const body = trimBlankLines(callout.lines.slice(1).map(line => line.replace(/^>[ \t]?/, "")));
  if (format === "body") return body;
  return [callout.title || defaultTitle, body].filter(Boolean).join("\n");
}

// Obsidian's own names for the same callout type.
const TYPE_ALIASES = [
  ["abstract", "summary", "tldr"],
  ["tip", "hint", "important"],
  ["success", "check", "done"],
  ["question", "help", "faq"],
  ["warning", "caution", "attention"],
  ["failure", "fail", "missing"],
  ["danger", "error"],
  ["quote", "cite"],
];
const CANONICAL_TYPES = new Map(TYPE_ALIASES.flatMap(names =>
  names.map((name): [string, string] => [name, names[0]])));

function canonicalType(type: string): string {
  return CANONICAL_TYPES.get(type) ?? type;
}

// "note, [!tip]、my-type" -> the types to compare with. Type names can contain spaces.
export function parseCalloutTypes(value: string): Set<string> {
  return new Set(value.split(/[,、，\n]/)
    .map(name => name.trim().replace(/^\[!/, "").replace(/\]$/, "").trim().toLowerCase())
    .filter(Boolean).map(canonicalType));
}

export function calloutTypeEnabled(type: string, filter: CalloutTypeFilter, types: Set<string>): boolean {
  if (filter === "all" || !types.size) return true;
  return types.has(canonicalType(type.toLowerCase())) === (filter === "include");
}
