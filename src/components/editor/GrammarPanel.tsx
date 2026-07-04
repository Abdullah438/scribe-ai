'use client';

import { Button } from '~/components/ui/button';
import { Card, CardContent } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { Check, ChevronRight, RefreshCw, Loader2 } from 'lucide-react';

interface GrammarError {
  start: number;
  end: number;
  message: string;
  shortMessage: string;
  ruleCategory: string;
  replacements: string[];
}

interface GrammarPanelProps {
  errors: GrammarError[];
  isChecking: boolean;
  onCheck: () => void;
  onSelectError: (error: GrammarError) => void;
  onApplySuggestion: (error: GrammarError, replacement: string) => void;
}

export function GrammarPanel({
  errors,
  isChecking,
  onCheck,
  onSelectError,
  onApplySuggestion,
}: GrammarPanelProps) {
  const categories = errors.reduce((acc: Record<string, number>, err) => {
    acc[err.ruleCategory] = (acc[err.ruleCategory] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex h-full flex-col space-y-4">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h3 className="text-sm font-bold tracking-wider text-muted-foreground uppercase">
            Assistant
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {errors.length} issue{errors.length === 1 ? '' : 's'} found
          </p>
        </div>
        <Button size="sm" variant="outline" disabled={isChecking} onClick={onCheck}>
          {isChecking ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <RefreshCw className="size-3.5" />
          )}
          Re-check
        </Button>
      </div>

      {errors.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pb-2">
          {Object.entries(categories).map(([cat, count]) => (
            <Badge key={cat} variant="outline" className="text-[10px]">
              {cat}: {count}
            </Badge>
          ))}
        </div>
      )}

      <div className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto">
        {errors.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-muted/30 p-8 text-center">
            <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Check className="size-5" />
            </div>
            <h4 className="text-sm font-semibold">All clear!</h4>
            <p className="mx-auto mt-1 max-w-[200px] text-xs text-muted-foreground">
              No spelling or grammatical issues detected in your document.
            </p>
          </div>
        ) : (
          errors.map((err, idx) => (
            <Card
              key={idx}
              onClick={() => onSelectError(err)}
              className="group relative cursor-pointer overflow-hidden transition-shadow hover:shadow-md"
            >
              <div className="absolute top-0 left-0 h-full w-1 bg-destructive/80" />
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="destructive" className="text-[10px]">
                      {err.ruleCategory}
                    </Badge>
                    <p className="mt-2 text-xs leading-relaxed font-semibold">
                      {err.message}
                    </p>
                  </div>
                  <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                </div>

                {err.replacements.length > 0 && (
                  <div className="space-y-2 border-t pt-2.5">
                    <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                      Correct with:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {err.replacements.slice(0, 4).map((rep) => (
                        <Button
                          key={rep}
                          size="sm"
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            onApplySuggestion(err, rep);
                          }}
                          className="h-auto px-2.5 py-1.5 text-xs"
                        >
                          {rep}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
