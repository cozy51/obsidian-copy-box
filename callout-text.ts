// The text of rendered Markdown without any syntax. Unlike innerText, the result is the same
// for folded callouts, leaves out buttons and icons, and keeps the TeX source of formulas.

const SKIPPED = "button, script, style, svg, .callout-icon, .callout-fold, .copy-box-callout-controls, " +
  ".collapse-indicator, .list-bullet, .code-block-flair, .edit-block-button, .embed-actions, " +
  // An embedded note adds its name, its properties and a link around its text.
  ".markdown-embed-link, .markdown-embed-title, .embed-title, .inline-title, .metadata-container, .frontmatter";
const SPACED = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "PRE", "TABLE", "BLOCKQUOTE", "HR"]);
const LINES = new Set(["DIV", "LI", "UL", "OL", "TR", "DT", "DD", "DL", "SECTION", "ARTICLE", "DETAILS", "SUMMARY"]);

export function renderedText(root: HTMLElement, textOf?: (element: Element) => string | undefined): string {
  let output = "";
  // Line breaks to write before the next text.
  let breaks = 0;
  const separate = (count: number) => { breaks = Math.max(breaks, count); };
  const write = (text: string) => {
    if (!text) return;
    if (breaks) {
      output = output.replace(/ +$/, "");
      if (output) output += "\n".repeat(breaks);
      breaks = 0;
    }
    output += text;
  };

  const visit = (node: Node, preformatted: boolean): void => {
    if (node.nodeType === 3) {
      const raw = node.nodeValue ?? "";
      if (preformatted) {
        write(raw);
        return;
      }
      const text = raw.replace(/[ \t\r\n]+/g, " ");
      const atStart = breaks > 0 || !output || /[ \n\t]$/.test(output);
      write(atStart ? text.replace(/^ /, "") : text);
      return;
    }
    if (node.nodeType !== 1) return;
    const element = node as HTMLElement;
    if (element.matches(SKIPPED)) return;

    const known = textOf?.(element);
    if (known !== undefined) {
      separate(2);
      write(known);
      separate(2);
      return;
    }
    if (element.classList.contains("math")) {
      const block = element.classList.contains("math-block");
      const formula = element.querySelector("[data-latex]")?.getAttribute("data-latex") ?? element.textContent ?? "";
      if (block) separate(2);
      write(formula.trim());
      if (block) separate(2);
      return;
    }
    const tag = element.tagName;
    if (tag === "BR") {
      output = output.replace(/ +$/, "") + "\n";
      return;
    }
    if (tag === "INPUT") {
      if (element.classList.contains("task-list-item-checkbox")) {
        write((element as HTMLInputElement).checked ? "☑ " : "☐ ");
      }
      return;
    }
    if (tag === "TR") {
      separate(1);
      Array.from(element.children).forEach((cell, index) => {
        if (index) write("\t");
        cell.childNodes.forEach(child => visit(child, preformatted));
      });
      separate(1);
      return;
    }

    const nestedList = (tag === "UL" || tag === "OL") && element.parentElement?.tagName === "LI";
    const list = (tag === "UL" || tag === "OL") && !nestedList;
    const gap = SPACED.has(tag) || list || element.classList.contains("callout") ? 2 : LINES.has(tag) ? 1 : 0;
    if (gap) separate(gap);
    if (tag === "LI" && element.parentElement?.tagName === "OL") {
      const items = Array.from(element.parentElement.children).filter(child => child.tagName === "LI");
      write(((element.parentElement as HTMLOListElement).start + items.indexOf(element)) + ". ");
      // The number and a paragraph inside a loose item share one line.
      const only = element.querySelector(":scope > p");
      if (only) {
        element.childNodes.forEach(child => {
          if (child === only) {
            child.childNodes.forEach(inner => visit(inner, preformatted));
            separate(2);
          } else {
            visit(child, preformatted);
          }
        });
        separate(gap);
        return;
      }
    }
    element.childNodes.forEach(child => visit(child, preformatted || tag === "PRE"));
    if (tag === "PRE") output = output.replace(/\n+$/, "");
    if (gap) separate(gap);
  };

  root.childNodes.forEach(child => visit(child, false));
  return output.replace(/[ \t]+$/gm, "").replace(/^\n+|\s+$/g, "");
}
