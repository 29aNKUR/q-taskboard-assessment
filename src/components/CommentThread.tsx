"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

type Comment = {
  id: string;
  body: string;
  createdAt: string;
  author: { id: string; name: string; email: string };
};

export function CommentThread({ taskId }: { taskId: string }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["comments", taskId],
    queryFn: () =>
      apiFetch<{ comments: Comment[] }>(`/api/tasks/${taskId}/comments`),
  });

  const addComment = useMutation({
    mutationFn: (input: { body: string }) =>
      apiFetch<{ comment: Comment }>(`/api/tasks/${taskId}/comments`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      setBody("");
      setError(null);
      queryClient.invalidateQueries({ queryKey: ["comments", taskId] });
    },
    onError: (err) =>
      setError(err instanceof Error ? err.message : "failed to post"),
  });

  return (
    <div className="mt-4 border-t border-border pt-4">
      <h3 className="text-sm font-medium mb-3">comments</h3>

      {isLoading && <p className="text-xs text-muted">loading…</p>}

      <div className="space-y-3 mb-4">
        {data?.comments.map((c) => (
          <div key={c.id} className="text-sm">
            <div className="flex items-baseline gap-2">
              <span className="font-medium">{c.author.name}</span>
              <span className="text-xs text-muted">
                {new Date(c.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="text-muted">{c.body}</p>
          </div>
        ))}
        {data && data.comments.length === 0 && (
          <p className="text-xs text-muted">no comments yet</p>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!body.trim()) return;
          addComment.mutate({ body: body.trim() });
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="add a comment…"
          className="flex-1 rounded-md bg-bg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-md bg-accent px-3 py-2 text-sm text-white"
        >
          post
        </button>
      </form>

      {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
    </div>
  );
}
