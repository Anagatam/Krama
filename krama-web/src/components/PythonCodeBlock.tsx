import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export type CodeLanguage = 'auto' | 'python' | 'curl' | 'node';

interface PythonCodeBlockProps {
  code: string;
  filename?: string;
  compact?: boolean;
  showHeader?: boolean;
  className?: string;
  language?: CodeLanguage;
}

const TOKEN_RE =
  /(#[^\n]*|\/\/[^\n]*|https?:\/\/[^\s"'`\\]+|"(?:\\.|[^"])*"\s*:|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|\b(?:from|import|as|def|return|if|else|for|in|const|let|var|await|async|new|function|export|POST|GET|PUT|DELETE|curl|pip|install)\b|\b(?:True|False|None|true|false|null|undefined)\b|(?<=\s)-[A-Za-z]+\b|\b[A-Z][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b|\.[A-Za-z_][A-Za-z0-9_]*|\b[a-z_][a-zA-Z0-9_]*(?=\s*[=:]))/g;

export function highlightCodeLine(line: string, _lang: CodeLanguage = 'auto'): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;

  while ((match = TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }
    const tok = match[0];
    let hoverCls = 'text-slate-200 group-hover/code:text-slate-100 group-hover/card:text-slate-100';

    if (tok.startsWith('#') || tok.startsWith('//')) {
      hoverCls =
        'text-slate-500 italic group-hover/code:text-slate-400 group-hover/card:text-slate-400';
    } else if (tok.startsWith('http://') || tok.startsWith('https://')) {
      hoverCls = 'text-slate-200 group-hover/code:text-sky-300 group-hover/card:text-sky-300';
    } else if (/^"(?:\\.|[^"])*"\s*:$/.test(tok)) {
      hoverCls = 'text-slate-200 group-hover/code:text-indigo-300 group-hover/card:text-indigo-300';
    } else if (tok.startsWith('"') || tok.startsWith("'")) {
      hoverCls =
        'text-slate-300 group-hover/code:text-emerald-400 group-hover/card:text-emerald-400';
    } else if (
      /^(from|import|as|def|return|if|else|for|in|const|let|var|await|async|new|function|export|POST|GET|PUT|DELETE|curl|pip|install)$/.test(
        tok
      )
    ) {
      hoverCls =
        'text-slate-300 font-medium group-hover/code:text-pink-400 group-hover/card:text-pink-400';
    } else if (/^(True|False|None|true|false|null|undefined)$/.test(tok)) {
      hoverCls =
        'text-slate-300 font-medium group-hover/code:text-violet-400 group-hover/card:text-violet-400';
    } else if (tok.startsWith('-')) {
      hoverCls =
        'text-slate-300 font-medium group-hover/code:text-amber-300 group-hover/card:text-amber-300';
    } else if (/^[A-Z]/.test(tok)) {
      hoverCls =
        'text-slate-200 font-semibold group-hover/code:text-amber-300 group-hover/card:text-amber-300';
    } else if (/^\d/.test(tok)) {
      hoverCls = 'text-slate-300 group-hover/code:text-orange-300 group-hover/card:text-orange-300';
    } else if (tok.startsWith('.')) {
      hoverCls = 'text-slate-300 group-hover/code:text-sky-300 group-hover/card:text-sky-300';
    } else {
      hoverCls = 'text-slate-300 group-hover/code:text-indigo-300 group-hover/card:text-indigo-300';
    }

    nodes.push(
      <span key={`${match.index}-${tok}`} className={`transition-colors duration-200 ${hoverCls}`}>
        {tok}
      </span>
    );
    lastIndex = match.index + tok.length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }
  return nodes.length > 0 ? nodes : ['\u00A0'];
}

export const PythonCodeBlock: React.FC<PythonCodeBlockProps> = ({
  code,
  filename = 'forecast.py',
  compact = true,
  showHeader = true,
  className = '',
  language = 'auto',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const lines = code.split('\n');

  return (
    <div
      className={`group/code min-w-0 w-full flex flex-col rounded-xl bg-[#0B101B] border border-slate-800/90 hover:border-slate-700 overflow-hidden shadow-inner transition-colors duration-200 ${className}`}
    >
      {showHeader && (
        <div className="px-3.5 py-1.5 bg-[#111827] border-b border-slate-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="w-2 h-2 rounded-full bg-slate-600/80 group-hover/code:bg-[#FF5F56] group-hover/card:bg-[#FF5F56] transition-colors duration-200" />
              <span className="w-2 h-2 rounded-full bg-slate-600/80 group-hover/code:bg-[#FFBD2E] group-hover/card:bg-[#FFBD2E] transition-colors duration-200 delay-[35ms]" />
              <span className="w-2 h-2 rounded-full bg-slate-600/80 group-hover/code:bg-[#27C93F] group-hover/card:bg-[#27C93F] transition-colors duration-200 delay-[70ms]" />
            </span>
            <span className="font-mono text-[10px] text-slate-500 group-hover/code:text-slate-300 group-hover/card:text-slate-300 transition-colors duration-200">
              {filename}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/80 hover:bg-slate-700/80 text-slate-400 group-hover/code:text-slate-200 font-mono text-[10px] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-2.5 h-2.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-2.5 h-2.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}
      <pre
        className={`flex-1 ${
          compact ? 'px-3.5 py-2.5 text-[11px] leading-[1.55]' : 'p-4 text-[11.5px] leading-relaxed'
        } font-mono text-slate-300 group-hover/code:text-slate-100 group-hover/card:text-slate-100 overflow-x-auto transition-colors duration-200`}
      >
        {lines.map((line, i) => (
          <div key={i} className="whitespace-pre pr-3">
            {highlightCodeLine(line, language)}
          </div>
        ))}
      </pre>
    </div>
  );
};
