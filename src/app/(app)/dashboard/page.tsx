'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '~/trpc/react';
import { Button } from '~/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { Skeleton } from '~/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '~/components/ui/alert-dialog';
import { Plus, Trash2, FileText, Calendar, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function DashboardPage() {
  const router = useRouter();
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);

  const { data: documents, isLoading, refetch } = api.document.list.useQuery(
    undefined,
    { refetchOnWindowFocus: false },
  );

  const createMutation = api.document.create.useMutation({
    onSuccess: (newDoc) => {
      toast.success('Document created!');
      if (newDoc?.id) {
        router.push(`/documents/${newDoc.id}`);
      }
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to create document');
    },
  });

  const deleteMutation = api.document.delete.useMutation({
    onSuccess: () => {
      toast.success('Document deleted!');
      setDeleteTarget(null);
      void refetch();
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to delete document');
    },
  });

  const handleCreateDocument = () => {
    createMutation.mutate({ title: 'Untitled Document' });
  };

  const getSnippet = (content: string) => {
    if (!content) return 'Empty document. Start writing...';
    const plainText = content.replace(/<[^>]*>/g, ' ');
    const cleanText = plainText.replace(/\s+/g, ' ').trim();
    if (!cleanText) return 'Empty document. Start writing...';
    return cleanText.length > 120
      ? cleanText.substring(0, 120) + '...'
      : cleanText;
  };

  const getWordCount = (content: string) => {
    if (!content) return 0;
    const plainText = content.replace(/<[^>]*>/g, ' ');
    return plainText.trim().split(/\s+/).filter(Boolean).length;
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Documents</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Proofread and refine your writing with AI-assisted editing.
          </p>
        </div>

        <Button
          onClick={handleCreateDocument}
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          New Document
        </Button>
      </div>

      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto pt-8">
        {isLoading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-12 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!isLoading && (!documents || documents.length === 0) && (
          <div className="flex min-h-[min(100%,28rem)] items-center justify-center">
            <Card className="w-full max-w-md border-dashed">
              <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
                <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
                  <FileText className="size-6 text-muted-foreground" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">No documents yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Create your first document and unlock the power of your AI
                    writing assistant.
                  </p>
                </div>
                <Button
                  onClick={handleCreateDocument}
                  disabled={createMutation.isPending}
                >
                  Create First Document
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {!isLoading && documents && documents.length > 0 && (
          <div className="grid grid-cols-1 gap-6 pb-2 md:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => (
              <Card
                key={doc.id}
                onClick={() => router.push(`/documents/${doc.id}`)}
                className="group relative cursor-pointer transition-shadow hover:shadow-md"
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="truncate text-base group-hover:text-primary">
                      {doc.title || 'Untitled'}
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={deleteMutation.isPending}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(doc.id);
                      }}
                      className="shrink-0 text-muted-foreground hover:text-destructive md:opacity-0 md:group-hover:opacity-100"
                      title="Delete document"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="gap-1 text-[10px]">
                      <Calendar className="size-3" />
                      {formatDate(doc.updatedAt)}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {getWordCount(doc.content)} words
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="line-clamp-3 text-xs leading-relaxed">
                    {getSnippet(doc.content)}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete document?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The document and all its snapshots
              will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (deleteTarget !== null) {
                  deleteMutation.mutate({ id: deleteTarget });
                }
              }}
            >
              {deleteMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
