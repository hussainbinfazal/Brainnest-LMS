// Mark this as a client component (it runs in the browser)
'use client';

// memo lets React skip re-rendering when the props did not change
import { memo } from 'react';
// react-markdown converts a markdown string into React elements
import ReactMarkdown from 'react-markdown';
// remark-gfm adds GitHub-style markdown: tables, strikethrough, task lists
import remarkGfm from 'remark-gfm';

// This component only needs the raw markdown string
type Props = { content: string };

// Memoized so typing in the input box does not re-parse old messages
export const MarkdownMessage = memo(function MarkdownMessage({ content }: Props) {
    // Return the renderer
    return (
        <ReactMarkdown
            // Turn on tables and other GFM features
            remarkPlugins={[remarkGfm]}
            // Override how each markdown element is drawn
            components={{
                // Paragraph: small gap below, none after the last one
                p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
                // Bold text: stronger color so it stands out inside the muted bubble
                strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
                // Bullet list
                ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5">{children}</ul>,
                // Numbered list
                ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5">{children}</ol>,
                // Headings: small, because the bubble is small
                h1: ({ children }) => <h3 className="mb-2 text-base font-semibold text-foreground">{children}</h3>,
                // Same style for h2
                h2: ({ children }) => <h4 className="mb-2 text-sm font-semibold text-foreground">{children}</h4>,
                // Code blocks: scroll sideways instead of stretching the bubble
                pre: ({ children }) => <pre className="mb-2 overflow-x-auto rounded-md bg-background/60 p-2 text-xs">{children}</pre>,
                // Inline code
                code: ({ children }) => <code className="rounded bg-background/60 px-1 py-0.5 font-mono text-xs">{children}</code>,
                // Table wrapper: the chat is narrow, so wide tables must scroll inside the bubble
                table: ({ children }) => (
                    // This div provides the horizontal scroll
                    <div className="my-2 overflow-x-auto">
                        {/* The actual table */}
                        <table className="w-full border-collapse text-xs">{children}</table>
                    </div>
                ),
                // Header cell
                th: ({ children }) => <th className="border border-border bg-background/60 px-2 py-1 text-left font-semibold">{children}</th>,
                // Body cell
                td: ({ children }) => <td className="border border-border px-2 py-1">{children}</td>,
            }}
        >
            {/* The markdown string to render */}
            {content}
        </ReactMarkdown>
    );
});