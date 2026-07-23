import React, { useMemo } from 'react';

export function Markdown({ content }: { content: string }) {
  const html = useMemo(() => {
    if (!content) return '';
    
    // Simple markdown parsing
    let parsed = content
      // Code blocks
      .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
      // Inline code
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      // Bold
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      // Italic
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      // Paragraphs (double newlines)
      .split('\n\n')
      .map(p => {
        if (p.startsWith('<pre>')) return p; // Don't wrap pre in p
        // Handle single newlines as line breaks
        const withBr = p.replace(/\n/g, '<br/>');
        return `<p>${withBr}</p>`;
      })
      .join('');
      
    return parsed;
  }, [content]);

  return (
    <div 
      className="markdown-body" 
      dangerouslySetInnerHTML={{ __html: html }} 
    />
  );
}
