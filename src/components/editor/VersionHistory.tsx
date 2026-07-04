'use client';

import { useState } from 'react';
import { api } from '~/trpc/react';
import { Button } from '~/components/ui/button';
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
import { Trash2, Calendar, Plus, RefreshCw, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface VersionHistoryProps {
  documentId: number;
  currentTitle: string;
  currentContent: string;
  onRestore: (content: string, title: string) => void;
}

export function VersionHistory({
  documentId,
  currentTitle,
  currentContent,
  onRestore,
}: VersionHistoryProps) {
  const [clearDialogOpen, setClearDialogOpen] = useState(false);

  const { data: versions, isLoading, refetch } = api.version.list.useQuery(
    { documentId },
    { refetchOnWindowFocus: false },
  );

  const createMutation = api.version.create.useMutation({
    onSuccess: () => {
      toast.success('Version snapshot saved!');
      void refetch();
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to save snapshot');
    },
  });

  const deleteMutation = api.version.deleteAll.useMutation({
    onSuccess: () => {
      toast.success('Version history cleared!');
      setClearDialogOpen(false);
      void refetch();
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to clear history');
    },
  });

  const handleCreateSnapshot = (type: string) => {
    if (!currentContent.trim()) {
      toast.error('Cannot save empty document snapshot');
      return;
    }
    createMutation.mutate({
      documentId,
      title: currentTitle,
      content: currentContent,
      versionType: type,
    });
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return '';
    return new Date(date).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="flex h-full flex-col space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold tracking-wider text-muted-foreground uppercase">
          History Snapshots
        </h3>
        {versions && versions.length > 0 && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setClearDialogOpen(true)}
            disabled={deleteMutation.isPending}
            className="text-muted-foreground hover:text-destructive"
            title="Delete all snapshots"
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleCreateSnapshot('Manual Backup')}
          disabled={createMutation.isPending}
          className="text-xs"
        >
          <Plus className="size-3.5" /> Manual Backup
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleCreateSnapshot('Pre-AI Rewrite')}
          disabled={createMutation.isPending}
          className="text-xs"
        >
          <Plus className="size-3.5" /> Pre-AI Save
        </Button>
      </div>

      <div className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto">
        {isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        )}

        {!isLoading && (!versions || versions.length === 0) && (
          <div className="rounded-xl border border-dashed bg-muted/30 p-8 text-center">
            <p className="text-xs text-muted-foreground">No snapshots saved yet.</p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Snapshots are useful to roll back changes when experimenting with AI.
            </p>
          </div>
        )}

        {!isLoading &&
          versions?.map((ver) => (
            <div
              key={ver.id}
              className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-primary/30"
            >
              <div>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-[10px]">
                    {ver.versionType}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Calendar className="size-3" />
                    {formatDate(ver.createdAt)}
                  </span>
                </div>
                <h4 className="mt-2 truncate text-xs font-bold">{ver.title}</h4>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                  {ver.content}
                </p>
              </div>

              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  onRestore(ver.content, ver.title);
                  toast.success('Version restored!');
                }}
                className="h-auto w-full py-1.5 text-xs"
              >
                <RefreshCw className="size-3" /> Restore Snapshot
              </Button>
            </div>
          ))}
      </div>

      <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all snapshots?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all saved versions for this document.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate({ documentId })}
            >
              {deleteMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              Clear All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
