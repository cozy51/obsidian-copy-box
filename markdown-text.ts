export const LINE_ENDING = /\r\n|\r|\n/g;

export function columns(text: string): number {
  let width = 0;
  for (const char of text) {
    width += char === "\t" ? 4 - (width % 4) : 1;
  }
  return width;
}

export function stripIndent(line: string, width: number): string {
  let index = 0;
  let consumed = 0;
  while (consumed < width && (line[index] === " " || line[index] === "\t")) {
    consumed += line[index] === "\t" ? 4 - (consumed % 4) : 1;
    index++;
  }
  return " ".repeat(Math.max(0, consumed - width)) + line.slice(index);
}
