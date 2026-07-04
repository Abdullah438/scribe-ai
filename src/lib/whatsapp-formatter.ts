/**
 * Convert HTML content to WhatsApp-compatible formatting.
 *
 * WhatsApp markdown reference:
 *   *bold*
 *   _italic_
 *   ~strikethrough~
 *   ```monospace```
 *   > quote (block quote)
 *   • bullet points
 *   1. numbered lists
 */
export function htmlToWhatsApp(html: string): string {
  if (typeof window === 'undefined') return ''; // Safety check for SSR

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  function walk(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.nodeValue ?? '';
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    const element = node as HTMLElement;
    const tagName = element.tagName.toUpperCase();

    let childrenContent = '';
    const childNodesArray = Array.from(element.childNodes);
    for (const child of childNodesArray) {
      childrenContent += walk(child);
    }

    switch (tagName) {
      case 'STRONG':
      case 'B': {
        const text = childrenContent.trim();
        return text ? `*${text}*` : '';
      }
      case 'EM':
      case 'I': {
        const text = childrenContent.trim();
        return text ? `_${text}_` : '';
      }
      case 'S':
      case 'DEL':
      case 'STRIKE': {
        const text = childrenContent.trim();
        return text ? `~${text}~` : '';
      }
      case 'CODE':
        return `\`\`\`${childrenContent}\`\`\``;
      case 'PRE':
        return `\`\`\`\n${childrenContent}\n\`\`\``;
      case 'P':
        return `\n${childrenContent}\n`;
      case 'BR':
        return '\n';
      case 'BLOCKQUOTE': {
        const text = childrenContent.trim();
        return text ? `\n> ${text.replace(/\n/g, '\n> ')}\n` : '';
      }
      case 'LI': {
        const text = childrenContent.trim();
        if (!text) return '';
        // Detect if parent is OL or UL
        const parentTag = element.parentElement?.tagName.toUpperCase();
        if (parentTag === 'OL') {
          const siblings = Array.from(element.parentElement?.children ?? []);
          const index = siblings.indexOf(element) + 1;
          return `\n${index}. ${text}`;
        }
        return `\n• ${text}`;
      }
      case 'UL':
      case 'OL': {
        const text = childrenContent.trim();
        return text ? `\n${text}\n` : '';
      }
      case 'H1':
      case 'H2':
      case 'H3':
      case 'H4':
      case 'H5':
      case 'H6': {
        const text = childrenContent.trim();
        return text ? `\n*${text.toUpperCase()}*\n` : '';
      }
      case 'A': {
        const href = element.getAttribute('href');
        return href ? `${childrenContent} (${href})` : childrenContent;
      }
      default:
        return childrenContent;
    }
  }

  // Walk body elements
  let result = '';
  const bodyNodesArray = Array.from(doc.body.childNodes);
  for (const child of bodyNodesArray) {
    result += walk(child);
  }

  // Clean up excessive newlines
  return result
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

