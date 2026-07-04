'use client';

import { useEffect, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import Highlight from '@tiptap/extension-highlight';

import { Input } from '~/components/ui/input';
import { Button } from '~/components/ui/button';
import { Separator } from '~/components/ui/separator';
import { Toggle } from '~/components/ui/toggle';
import { ScrollArea } from '~/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '~/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '~/components/ui/dropdown-menu';
import {
  CheckCheck,
  Loader2,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Undo2,
  Redo2,
  Eye,
  EyeOff,
  Copy,
  ChevronDown,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import { htmlToWhatsApp } from '~/lib/whatsapp-formatter';
import {
  AI_INSERT_HIGHLIGHT_COLOR,
  normalizeAiText,
  plainTextToEditorHtml,
} from '~/lib/plain-text-to-html';
import type { Editor } from '@tiptap/react';

interface GrammarError {
  start: number;
  end: number;
  message: string;
  shortMessage: string;
  ruleCategory: string;
  replacements: string[];
}

interface DocumentEditorProps {
  title: string;
  content: string;
  errors?: GrammarError[];
  isSaving: boolean;
  onChangeTitle: (title: string) => void;
  onChangeContent: (content: string, plainText: string) => void;
  onSelectSelection: (selection: { start: number; end: number; text: string } | null) => void;
}

function getPosFromTextOffset(
  doc: {
    content: { size: number };
    textBetween: (from: number, to: number, separator?: string) => string;
  },
  offset: number,
): number {
  let low = 0;
  let high = doc.content.size;
  let bestPos = 0;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const textLen = doc.textBetween(0, mid, '\n').length;

    if (textLen === offset) {
      bestPos = mid;
      break;
    } else if (textLen < offset) {
      bestPos = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return bestPos;
}

interface FocusEditorErrorDetail {
  start: number;
  end: number;
}

interface ApplyEditorSuggestionDetail {
  err: GrammarError;
  replacement: string;
}

interface ApplyEditorRewriteDetail {
  rewrittenText: string;
}

function ToolbarToggle({
  label,
  pressed,
  onPressedChange,
  children,
}: {
  label: string;
  pressed: boolean;
  onPressedChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Toggle
            size="sm"
            pressed={pressed}
            onPressedChange={onPressedChange}
            aria-label={label}
          >
            {children}
          </Toggle>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function flashAiInsert(editor: Editor, from: number, to: number) {
  if (from >= to) return;

  editor
    .chain()
    .setTextSelection({ from, to })
    .setHighlight({ color: AI_INSERT_HIGHLIGHT_COLOR })
    .scrollIntoView()
    .run();

  window.setTimeout(() => {
    editor
      .chain()
      .setTextSelection({ from, to })
      .unsetHighlight()
      .setTextSelection(to)
      .run();
  }, 2200);
}

export function DocumentEditor({
  title,
  content,
  errors: _errors,
  isSaving,
  onChangeTitle,
  onChangeContent,
  onSelectSelection,
}: DocumentEditorProps) {
  const [isPreview, setIsPreview] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Placeholder.configure({
        placeholder: 'Start typing your thoughts here...',
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-primary underline cursor-pointer',
        },
      }),
      Highlight.configure({
        multicolor: true,
      }),
    ],
    content: content || '',
    onUpdate: ({ editor }) => {
      onChangeContent(editor.getHTML(), editor.getText());
    },
    onSelectionUpdate: ({ editor }) => {
      const { from, to, empty } = editor.state.selection;
      if (!empty) {
        const text = editor.state.doc.textBetween(from, to, ' ');
        onSelectSelection({ start: from, end: to, text });
      } else {
        onSelectSelection(null);
      }
    },
    editorProps: {
      attributes: {
        class:
          'tiptap-editor ProseMirror outline-none min-h-[400px] focus:outline-none max-w-none',
      },
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(!isPreview);
    }
  }, [isPreview, editor]);

  useEffect(() => {
    if (!editor) return;

    const handleFocusError = (e: Event) => {
      const customEvent = e as CustomEvent<FocusEditorErrorDetail>;
      const { start, end } = customEvent.detail;
      const startPos = getPosFromTextOffset(editor.state.doc, start);
      const endPos = getPosFromTextOffset(editor.state.doc, end);

      editor.commands.setTextSelection({ from: startPos, to: endPos });

      const dom = editor.view.nodeDOM(startPos) as HTMLElement;
      if (dom) {
        dom.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        editor.view.focus();
      }
    };

    const handleApplySuggestion = (e: Event) => {
      const customEvent = e as CustomEvent<ApplyEditorSuggestionDetail>;
      const { err, replacement } = customEvent.detail;
      const startPos = getPosFromTextOffset(editor.state.doc, err.start);
      const endPos = getPosFromTextOffset(editor.state.doc, err.end);

      editor.commands.insertContentAt({ from: startPos, to: endPos }, replacement);
      editor.commands.focus();
    };

    const handleApplyRewrite = (e: Event) => {
      const customEvent = e as CustomEvent<ApplyEditorRewriteDetail>;
      const html = plainTextToEditorHtml(
        normalizeAiText(customEvent.detail.rewrittenText),
      );
      const { from, to, empty } = editor.state.selection;

      if (!empty) {
        const insertFrom = from;
        editor.chain().focus().insertContentAt({ from, to }, html).run();
        const insertTo = editor.state.selection.from;
        flashAiInsert(editor, insertFrom, insertTo);
      } else {
        editor.chain().focus().setContent(html).run();
        const end = editor.state.doc.content.size;
        flashAiInsert(editor, 1, Math.max(1, end - 1));
      }

      editor.commands.focus();
    };

    window.addEventListener('focus-editor-error', handleFocusError);
    window.addEventListener('apply-editor-suggestion', handleApplySuggestion);
    window.addEventListener('apply-editor-rewrite', handleApplyRewrite);

    return () => {
      window.removeEventListener('focus-editor-error', handleFocusError);
      window.removeEventListener('apply-editor-suggestion', handleApplySuggestion);
      window.removeEventListener('apply-editor-rewrite', handleApplyRewrite);
    };
  }, [editor]);

  const handleCopyFormatted = async () => {
    if (!editor) return;
    try {
      const html = editor.getHTML();
      const text = editor.getText();
      const blobHtml = new Blob([html], { type: 'text/html' });
      const blobText = new Blob([text], { type: 'text/plain' });

      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': blobHtml,
          'text/plain': blobText,
        }),
      ]);
      toast.success('Formatted content copied to clipboard!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to copy formatted text.');
    }
  };

  const handleCopyText = async () => {
    if (!editor) return;
    try {
      await navigator.clipboard.writeText(editor.getText());
      toast.success('Text-only content copied to clipboard!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to copy plain text.');
    }
  };

  const handleCopyWhatsApp = async () => {
    if (!editor) return;
    try {
      const whatsappText = htmlToWhatsApp(editor.getHTML());
      await navigator.clipboard.writeText(whatsappText);
      toast.success('WhatsApp-formatted content copied to clipboard!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to copy WhatsApp text.');
    }
  };

  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex shrink-0 items-center justify-between border-b bg-muted/30 px-6 py-4">
        <Input
          type="text"
          placeholder="Untitled Document"
          value={title}
          onChange={(e) => onChangeTitle(e.target.value)}
          className="h-auto max-w-sm border-none bg-transparent px-2 py-1 text-lg font-bold shadow-none focus-visible:ring-0"
        />

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {isSaving ? (
            <>
              <Loader2 className="size-3.5 animate-spin text-primary" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <CheckCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Saved</span>
            </>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b bg-muted/20 px-4 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {!isPreview && editor ? (
            <>
              <ToolbarToggle
                label="Bold"
                pressed={editor.isActive('bold')}
                onPressedChange={() => editor.chain().focus().toggleBold().run()}
              >
                <Bold className="size-4" />
              </ToolbarToggle>
              <ToolbarToggle
                label="Italic"
                pressed={editor.isActive('italic')}
                onPressedChange={() => editor.chain().focus().toggleItalic().run()}
              >
                <Italic className="size-4" />
              </ToolbarToggle>
              <ToolbarToggle
                label="Underline"
                pressed={editor.isActive('underline')}
                onPressedChange={() => editor.chain().focus().toggleUnderline().run()}
              >
                <UnderlineIcon className="size-4" />
              </ToolbarToggle>
              <ToolbarToggle
                label="Strikethrough"
                pressed={editor.isActive('strike')}
                onPressedChange={() => editor.chain().focus().toggleStrike().run()}
              >
                <Strikethrough className="size-4" />
              </ToolbarToggle>

              <Separator orientation="vertical" className="mx-1 h-5" />

              <ToolbarToggle
                label="Heading 1"
                pressed={editor.isActive('heading', { level: 1 })}
                onPressedChange={() =>
                  editor.chain().focus().toggleHeading({ level: 1 }).run()
                }
              >
                <Heading1 className="size-4" />
              </ToolbarToggle>
              <ToolbarToggle
                label="Heading 2"
                pressed={editor.isActive('heading', { level: 2 })}
                onPressedChange={() =>
                  editor.chain().focus().toggleHeading({ level: 2 }).run()
                }
              >
                <Heading2 className="size-4" />
              </ToolbarToggle>

              <Separator orientation="vertical" className="mx-1 h-5" />

              <ToolbarToggle
                label="Bullet List"
                pressed={editor.isActive('bulletList')}
                onPressedChange={() => editor.chain().focus().toggleBulletList().run()}
              >
                <List className="size-4" />
              </ToolbarToggle>
              <ToolbarToggle
                label="Ordered List"
                pressed={editor.isActive('orderedList')}
                onPressedChange={() => editor.chain().focus().toggleOrderedList().run()}
              >
                <ListOrdered className="size-4" />
              </ToolbarToggle>
              <ToolbarToggle
                label="Blockquote"
                pressed={editor.isActive('blockquote')}
                onPressedChange={() => editor.chain().focus().toggleBlockquote().run()}
              >
                <Quote className="size-4" />
              </ToolbarToggle>

              <Separator orientation="vertical" className="mx-1 h-5" />

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => editor.chain().focus().undo().run()}
                      aria-label="Undo"
                    >
                      <Undo2 className="size-4" />
                    </Button>
                  }
                />
                <TooltipContent>Undo</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => editor.chain().focus().redo().run()}
                      aria-label="Redo"
                    >
                      <Redo2 className="size-4" />
                    </Button>
                  }
                />
                <TooltipContent>Redo</TooltipContent>
              </Tooltip>
            </>
          ) : isPreview ? (
            <span className="flex items-center gap-1.5 px-2 text-xs font-semibold text-muted-foreground">
              <Eye className="size-3.5 text-primary" />
              Preview Mode (Read Only)
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPreview(!isPreview)}
          >
            {isPreview ? (
              <>
                <EyeOff className="size-3.5" />
                Edit Document
              </>
            ) : (
              <>
                <Eye className="size-3.5" />
                Preview Mode
              </>
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border bg-background px-2.5 text-xs font-semibold">
              <Copy className="size-3.5" />
              Copy Content
              <ChevronDown className="size-3 opacity-60" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={handleCopyFormatted}>
                <FileText className="size-3.5 text-primary" />
                Copy Formatted (HTML)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleCopyText}>
                <FileText className="size-3.5 text-muted-foreground" />
                Copy (Text Only)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleCopyWhatsApp}>
                <MessageSquare className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                Copy for WhatsApp
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <ScrollArea className="no-scrollbar min-h-0 flex-1">
        <div className="px-6 py-6 md:px-12">
          <div className="mx-auto max-w-3xl">
            <div className={isPreview ? 'tiptap-preview' : 'tiptap-editor'}>
              <EditorContent editor={editor} />
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
