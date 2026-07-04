'use client';

import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '~/trpc/react';
import { DocumentEditor } from '~/components/editor/DocumentEditor';
import { GrammarPanel } from '~/components/editor/GrammarPanel';
import { ImprovePanel } from '~/components/editor/ImprovePanel';
import { VersionHistory } from '~/components/editor/VersionHistory';
import { Button } from '~/components/ui/button';
import { Skeleton } from '~/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

interface PageProps {
  params: Promise<{ id: string }>;
}

interface GrammarError {
  start: number;
  end: number;
  message: string;
  shortMessage: string;
  ruleCategory: string;
  replacements: string[];
}

export default function DocumentPage({ params }: PageProps) {
  const router = useRouter();
  const { id: rawId } = React.use(params);
  const docId = parseInt(rawId, 10);

  const { data: document, isLoading, error } = api.document.getById.useQuery(
    { id: docId },
    {
      refetchOnWindowFocus: false,
      retry: false,
    },
  );

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [plainText, setPlainText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<GrammarError[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [activeTab, setActiveTab] = useState('assistant');
  const [selection, setSelection] = useState<{
    start: number;
    end: number;
    text: string;
  } | null>(null);

  const isLoadedRef = useRef(false);
  const lastSavedTitleRef = useRef('');
  const lastSavedContentRef = useRef('');
  const lastCheckedTextRef = useRef('');

  useEffect(() => {
    if (document && !isLoadedRef.current) {
      setTitle(document.title);
      setContent(document.content);
      lastSavedTitleRef.current = document.title;
      lastSavedContentRef.current = document.content;
      const text = document.content
        ? document.content.replace(/<[^>]*>/g, '')
        : '';
      setPlainText(text);
      lastCheckedTextRef.current = text;
      isLoadedRef.current = true;
    }
  }, [document]);

  useEffect(() => {
    if (error) {
      toast.error('Could not load document');
      router.push('/dashboard');
    }
  }, [error, router]);

  const updateMutation = api.document.update.useMutation({
    onSuccess: (updatedDoc) => {
      setIsSaving(false);
      if (updatedDoc) {
        lastSavedTitleRef.current = updatedDoc.title;
        lastSavedContentRef.current = updatedDoc.content;
      }
    },
    onError: () => {
      setIsSaving(false);
      toast.error('Autosave failed');
    },
  });

  const grammarMutation = api.grammar.check.useMutation({
    onSuccess: (res) => {
      setErrors(res.errors as GrammarError[]);
      setIsChecking(false);
    },
    onError: (err) => {
      setIsChecking(false);
      toast.error(err.message || 'Grammar check failed');
    },
  });

  const { mutate: updateDoc } = updateMutation;
  const { mutate: checkGrammar } = grammarMutation;

  const snapshotMutation = api.version.create.useMutation();

  useEffect(() => {
    if (!isLoadedRef.current) return;

    if (
      title === lastSavedTitleRef.current &&
      content === lastSavedContentRef.current
    ) {
      return;
    }

    setIsSaving(true);
    const saveTimer = setTimeout(() => {
      updateDoc({
        id: docId,
        title,
        content,
      });
      lastSavedTitleRef.current = title;
      lastSavedContentRef.current = content;
    }, 1500);

    return () => clearTimeout(saveTimer);
  }, [title, content, docId, updateDoc]);

  useEffect(() => {
    if (!plainText.trim() || !isLoadedRef.current) {
      setErrors([]);
      return;
    }

    if (plainText === lastCheckedTextRef.current) {
      return;
    }

    setIsChecking(true);
    const checkTimer = setTimeout(() => {
      checkGrammar({ text: plainText });
      lastCheckedTextRef.current = plainText;
    }, 2000);

    return () => clearTimeout(checkTimer);
  }, [plainText, checkGrammar]);

  const handleManualCheck = () => {
    if (!plainText.trim()) {
      toast.error('Write some content first to check spelling');
      return;
    }
    setIsChecking(true);
    checkGrammar({ text: plainText });
    lastCheckedTextRef.current = plainText;
  };

  const handleSelectError = (err: GrammarError) => {
    const event = new CustomEvent('focus-editor-error', {
      detail: { start: err.start, end: err.end },
    });
    window.dispatchEvent(event);
  };

  const handleApplySuggestion = (err: GrammarError, replacement: string) => {
    const event = new CustomEvent('apply-editor-suggestion', {
      detail: { err, replacement },
    });
    window.dispatchEvent(event);

    const originalLength = err.end - err.start;
    const diff = replacement.length - originalLength;

    const shiftedErrors = errors
      .filter((e) => e !== err)
      .map((e) => {
        if (e.start > err.start) {
          return {
            ...e,
            start: e.start + diff,
            end: e.end + diff,
          };
        }
        return e;
      });
    setErrors(shiftedErrors);
    toast.success('Correction applied!');
  };

  const handleApplyRewrite = (rewrittenText: string) => {
    snapshotMutation.mutate({
      documentId: docId,
      title: title,
      content: content,
      versionType: 'Pre-AI Rewrite',
    });

    const event = new CustomEvent('apply-editor-rewrite', {
      detail: { rewrittenText },
    });
    window.dispatchEvent(event);

    toast.success('Rewrite applied! Previous version backed up to Snapshots.');
  };

  const handleRestoreSnapshot = (
    restoredContent: string,
    restoredTitle: string,
  ) => {
    setTitle(restoredTitle);
    setContent(restoredContent);
    const text = restoredContent
      ? restoredContent.replace(/<[^>]*>/g, '')
      : '';
    setPlainText(text);
    updateMutation.mutate({
      id: docId,
      title: restoredTitle,
      content: restoredContent,
    });
  };

  const handleContentChange = (
    newContentHtml: string,
    newPlainText: string,
  ) => {
    setContent(newContentHtml);
    setPlainText(newPlainText);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1 space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-[500px] w-full" />
        </div>
        <Skeleton className="h-[500px] w-full lg:w-80" />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-6 lg:flex-row">
      <div className="flex min-h-[500px] min-w-0 flex-1 flex-col lg:h-full">
        <div className="mb-4 flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="outline" size="icon">
              <ArrowLeft className="size-4" />
            </Button>
          </Link>
          <span className="text-sm text-muted-foreground">Document Editor</span>
        </div>

        <DocumentEditor
          title={title}
          content={content}
          errors={errors}
          isSaving={isSaving}
          onChangeTitle={setTitle}
          onChangeContent={handleContentChange}
          onSelectSelection={setSelection}
        />
      </div>

      <div className="flex min-h-[450px] w-full shrink-0 flex-col overflow-hidden rounded-xl border bg-card shadow-sm lg:h-full lg:w-80">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex h-full flex-col gap-0"
        >
          <TabsList variant="line" className="h-auto w-full rounded-none border-b bg-muted/50 p-0">
            <TabsTrigger value="assistant" className="flex-1 rounded-none py-3 text-xs">
              Assistant
            </TabsTrigger>
            <TabsTrigger value="rewrite" className="flex-1 rounded-none py-3 text-xs">
              AI Rewrite
            </TabsTrigger>
            <TabsTrigger value="history" className="flex-1 rounded-none py-3 text-xs">
              Snapshots
            </TabsTrigger>
          </TabsList>

          <TabsContent value="assistant" className="flex-1 overflow-hidden p-5">
            <GrammarPanel
              errors={errors}
              isChecking={isChecking}
              onCheck={handleManualCheck}
              onSelectError={handleSelectError}
              onApplySuggestion={handleApplySuggestion}
            />
          </TabsContent>

          <TabsContent value="rewrite" className="flex-1 overflow-hidden p-5">
            <ImprovePanel
              currentContent={plainText}
              selection={selection}
              onApplyRewrite={handleApplyRewrite}
            />
          </TabsContent>

          <TabsContent value="history" className="flex-1 overflow-hidden p-5">
            <VersionHistory
              documentId={docId}
              currentTitle={title}
              currentContent={content}
              onRestore={handleRestoreSnapshot}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
