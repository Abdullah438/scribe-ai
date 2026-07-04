/**
 * Normalize plain text from AI/JSON streams into real newlines and spacing.
 */
export function normalizeAiText(text: string): string {
  return text
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\r/g, '\r')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isBulletLine(line: string): boolean {
  return /^\s*[-*•]\s+/.test(line);
}

function isNumberedLine(line: string): boolean {
  return /^\s*\d+[.)]\s+/.test(line);
}

function isHeadingLine(line: string): boolean {
  return /^\s*#{1,6}\s+/.test(line);
}

function stripBulletPrefix(line: string): string {
  return line.replace(/^\s*[-*•]\s+/, '');
}

function stripNumberedPrefix(line: string): string {
  return line.replace(/^\s*\d+[.)]\s+/, '');
}

function parseHeading(line: string): { level: number; text: string } | null {
  const match = /^\s*(#{1,6})\s+(.*)$/.exec(line.trim());
  if (!match) return null;
  return {
    level: Math.min(match[1]!.length, 2),
    text: match[2]!.trim(),
  };
}

function isListStart(line: string): boolean {
  return isBulletLine(line) || isNumberedLine(line);
}

/**
 * Convert AI plain-text output into HTML that Tiptap can render with
 * paragraphs, line breaks, lists, and headings preserved.
 *
 * Handles mixed blocks such as an intro sentence followed by "- bullet" lines
 * separated by single newlines (common in email-style AI output).
 */
export function plainTextToEditorHtml(text: string): string {
  const normalized = normalizeAiText(text);
  if (!normalized) return '<p></p>';

  const lines = normalized.split('\n');
  const htmlParts: string[] = [];
  let index = 0;

  while (index < lines.length) {
    while (index < lines.length && !lines[index]!.trim()) {
      index++;
    }
    if (index >= lines.length) break;

    const currentLine = lines[index]!;

    const heading = parseHeading(currentLine);
    if (heading) {
      const tag = heading.level === 1 ? 'h1' : 'h2';
      htmlParts.push(`<${tag}>${escapeHtml(heading.text)}</${tag}>`);
      index++;
      continue;
    }

    if (isBulletLine(currentLine)) {
      const items: string[] = [];
      while (index < lines.length && lines[index]!.trim() && isBulletLine(lines[index]!)) {
        items.push(stripBulletPrefix(lines[index]!.trim()));
        index++;
      }
      htmlParts.push(
        `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`,
      );
      continue;
    }

    if (isNumberedLine(currentLine)) {
      const items: string[] = [];
      while (index < lines.length && lines[index]!.trim() && isNumberedLine(lines[index]!)) {
        items.push(stripNumberedPrefix(lines[index]!.trim()));
        index++;
      }
      htmlParts.push(
        `<ol>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ol>`,
      );
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const line = lines[index]!;
      if (!line.trim()) break;
      if (isListStart(line) || isHeadingLine(line)) break;
      paragraphLines.push(line);
      index++;
    }

    if (paragraphLines.length > 0) {
      const inner = paragraphLines
        .map((line) => escapeHtml(line))
        .join('<br>');
      htmlParts.push(`<p>${inner}</p>`);
    }
  }

  return htmlParts.join('') || '<p></p>';
}

export const AI_INSERT_HIGHLIGHT_COLOR = '#818cf8';
