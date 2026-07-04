'use client';

import { useState } from 'react';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Badge } from '~/components/ui/badge';
import { FileText, Check, AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { normalizeAiText } from '~/lib/plain-text-to-html';

interface SelectionContext {
  start: number;
  end: number;
  text: string;
}

interface ImprovePanelProps {
  currentContent: string;
  selection: SelectionContext | null;
  onApplyRewrite: (rewrittenText: string) => void;
}

const PRESETS = [
  { label: 'Concise', instruction: 'make it concise, direct, and clear' },
  { label: 'Formal', instruction: 'rewrite in a highly professional and formal tone' },
  { label: 'Casual', instruction: 'rewrite in a friendly, engaging, and casual tone' },
  { label: 'Persuasive', instruction: 'make it highly persuasive, compelling, and powerful' },
  { label: 'Creative', instruction: 'rewrite with creative, engaging, and imaginative language' },
  { label: 'Simplify', instruction: 'simplify the language to make it easy to understand for everyone' },
  { label: 'Active Voice', instruction: 'rewrite using active voice and stronger action verbs' },
  { label: 'Storytelling', instruction: 'rewrite in a storytelling format, making it narrative and engaging' },
  { label: 'Email Format', instruction: 'format as a professional email with a clear subject line, greeting, body, and sign-off' },
  { label: 'Blog Post', instruction: 'rewrite in an engaging blog post format with structured sections and headers' },
  { label: 'Exec Summary', instruction: 'summarize into a concise executive summary highlighting key takeaways' },
  { label: 'Academic', instruction: 'rewrite in a scholarly, objective academic style using formal vocabulary' },
  { label: 'Social Post', instruction: 'format as a punchy, engaging social media post with hashtags' },
  { label: 'Bullets', instruction: 'convert the text into a clean, structured bulleted list' },
  { label: 'Fix Grammar', instruction: 'only correct grammatical, spelling, and punctuation errors while keeping the original wording' },
  { label: 'Punchy', instruction: 'rewrite using short, impactful sentences to make it fast-paced and punchy' },
  { label: 'Polite', instruction: 'make the tone gentler, softer, and more polite' },
  { label: 'TL;DR', instruction: 'provide a single-sentence summary of the text' },
];

function parsePartialJson(jsonStr: string) {
  let rewritten = '';
  let reason = '';

  const rewrittenIdx = jsonStr.indexOf('"rewritten":');
  if (rewrittenIdx !== -1) {
    const valStartIdx = jsonStr.indexOf('"', rewrittenIdx + 12);
    if (valStartIdx !== -1) {
      let valEndIdx = -1;
      let escaped = false;
      for (let i = valStartIdx + 1; i < jsonStr.length; i++) {
        const char = jsonStr[i];
        if (escaped) {
          escaped = false;
        } else if (char === '\\') {
          escaped = true;
        } else if (char === '"') {
          valEndIdx = i;
          break;
        }
      }
      if (valEndIdx !== -1) {
        rewritten = jsonStr.substring(valStartIdx + 1, valEndIdx);
      } else {
        rewritten = jsonStr.substring(valStartIdx + 1);
        if (rewritten.endsWith('\\')) rewritten = rewritten.slice(0, -1);
      }
    }
  }

  const reasonIdx = jsonStr.indexOf('"reason":');
  if (reasonIdx !== -1) {
    const valStartIdx = jsonStr.indexOf('"', reasonIdx + 9);
    if (valStartIdx !== -1) {
      let valEndIdx = -1;
      let escaped = false;
      for (let i = valStartIdx + 1; i < jsonStr.length; i++) {
        const char = jsonStr[i];
        if (escaped) {
          escaped = false;
        } else if (char === '\\') {
          escaped = true;
        } else if (char === '"') {
          valEndIdx = i;
          break;
        }
      }
      if (valEndIdx !== -1) {
        reason = jsonStr.substring(valStartIdx + 1, valEndIdx);
      } else {
        reason = jsonStr.substring(valStartIdx + 1);
        if (reason.endsWith('\\')) reason = reason.slice(0, -1);
      }
    }
  }

  const unescape = (str: string): string => {
    try {
      return JSON.parse('"' + str.replace(/"/g, '\\"') + '"') as string;
    } catch {
      return str;
    }
  };

  return {
    rewritten: unescape(rewritten),
    reason: unescape(reason),
  };
}

export function ImprovePanel({
  currentContent,
  selection,
  onApplyRewrite,
}: ImprovePanelProps) {
  const [customInstruction, setCustomInstruction] = useState('');
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedRewritten, setStreamedRewritten] = useState('');
  const [streamedReason, setStreamedReason] = useState('');

  const targetText = selection?.text?.trim() ? selection.text : currentContent;
  const isSelection = !!selection?.text?.trim();

  const handleImprove = async (instructionText: string) => {
    if (!targetText.trim()) {
      toast.error('No text available to improve');
      return;
    }

    setIsStreaming(true);
    setStreamedRewritten('');
    setStreamedReason('');

    try {
      const response = await fetch('/api/improve/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: targetText,
          instruction: instructionText,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || `Server error: ${response.status}`);
      }

      if (!response.body) {
        throw new Error('Readable stream not supported');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          if (trimmed.startsWith('data: ')) {
            try {
              const data = JSON.parse(trimmed.substring(6)) as { chunk?: string };
              if (data.chunk) {
                accumulatedText += data.chunk;
                const parsed = parsePartialJson(accumulatedText);
                setStreamedRewritten(parsed.rewritten);
                setStreamedReason(parsed.reason);
              }
            } catch (e) {
              console.warn('Error parsing SSE JSON line:', trimmed, e);
            }
          } else if (trimmed.startsWith('event: error')) {
            const dataLine = lines.find((l) => l.startsWith('data: '));
            let msg = 'Model generation failed';
            if (dataLine) {
              try {
                const parsed = JSON.parse(dataLine.substring(6)) as {
                  message?: string;
                };
                msg = parsed.message ?? msg;
              } catch {
                /* ignore parse errors */
              }
            }
            throw new Error(msg);
          }
        }
      }

      try {
        const final = JSON.parse(accumulatedText) as {
          rewritten?: string;
          reason?: string;
        };
        if (final.rewritten) setStreamedRewritten(final.rewritten);
        if (final.reason) setStreamedReason(final.reason);
      } catch {
        const parsed = parsePartialJson(accumulatedText);
        setStreamedRewritten(parsed.rewritten);
        setStreamedReason(parsed.reason);
      }

      toast.success('Rewrite finished!');
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Improvement rewrite failed';
      toast.error(message);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleApply = () => {
    if (!streamedRewritten.trim()) return;
    onApplyRewrite(streamedRewritten);
    setStreamedRewritten('');
    setStreamedReason('');
    setActivePreset(null);
    setCustomInstruction('');
  };

  return (
    <div className="flex h-full flex-col space-y-4">
      <div className="border-b pb-3">
        <h3 className="text-sm font-bold tracking-wider text-muted-foreground uppercase">
          AI Rewrite
        </h3>
        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <FileText className="size-3.5" />
          {isSelection && selection ? (
            <span className="truncate">
              Target:{' '}
              <strong className="text-primary">Selected text</strong> (
              {selection.text.length} chars)
            </span>
          ) : (
            <span>
              Target: <strong>Whole document</strong>
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
          Presets
        </label>
        <div className="no-scrollbar grid max-h-40 grid-cols-2 gap-2 overflow-y-auto">
          {PRESETS.map((preset) => (
            <Button
              key={preset.label}
              size="sm"
              variant={activePreset === preset.label ? 'default' : 'outline'}
              disabled={isStreaming}
              onClick={() => {
                setActivePreset(preset.label);
                void handleImprove(preset.instruction);
              }}
              className="text-xs"
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
          Custom Instruction
        </label>
        <div className="flex gap-2">
          <Input
            placeholder="e.g. make it professional, translate to Spanish"
            value={customInstruction}
            onChange={(e) => setCustomInstruction(e.target.value)}
            disabled={isStreaming}
            className="h-9 text-xs"
          />
          <Button
            size="sm"
            disabled={isStreaming || !customInstruction.trim()}
            onClick={() => {
              setActivePreset(null);
              void handleImprove(customInstruction);
            }}
            className="h-9 shrink-0 px-3"
          >
            Go
          </Button>
        </div>
      </div>

      <div className="no-scrollbar relative min-h-0 flex-1 space-y-3 overflow-y-auto rounded-xl border bg-muted/30 p-3.5">
        {isStreaming && !streamedRewritten && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-background/60 backdrop-blur-sm">
            <Loader2 className="mb-2 size-6 animate-spin text-primary" />
            <span className="text-xs text-muted-foreground">
              Invoking Ollama...
            </span>
          </div>
        )}

        {!streamedRewritten && !isStreaming && (
          <div className="flex h-full items-center justify-center py-10 text-center text-xs text-muted-foreground">
            Select a style preset or enter a custom prompt above to start
            rewriting your text.
          </div>
        )}

        {streamedRewritten && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Badge variant="outline" className="text-[9px] tracking-widest uppercase">
                Rewritten Output
              </Badge>
              <div className="rounded-lg border bg-card p-3 text-xs leading-relaxed whitespace-pre-wrap select-text">
                {normalizeAiText(streamedRewritten)}
              </div>
            </div>

            {streamedReason && (
              <div className="space-y-1 rounded-lg border border-amber-500/20 bg-amber-500/5 p-2.5">
                <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-widest text-amber-600 uppercase dark:text-amber-400">
                  <AlertTriangle className="size-3" /> Explanation of Changes
                </span>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {streamedReason}
                </p>
              </div>
            )}

            <Button size="sm" onClick={handleApply} className="w-full">
              <Check className="size-3.5" /> Replace Target Text
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
