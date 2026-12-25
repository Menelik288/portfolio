import { Fragment, type ReactNode } from 'react'

/** The small part of Markdown the assistant uses. Builds React nodes, so no HTML from the model is ever injected. */
const INLINE = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\([^)\s]+\)|https?:\/\/[^\s<>)\]]+[^\s<>)\].,;:!?'"])/g

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (i % 2 === 0) return part
    if (part[0] === '`') return <code key={i} className="rounded bg-bg px-1.5 py-0.5 text-[0.9em]">{part.slice(1, -1)}</code>
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part[0] === '*') return <em key={i}>{part.slice(1, -1)}</em>
    const link = part.match(/^\[(.+)\]\((.+)\)$/)
    const href = link ? link[2] : part
    const label = link ? link[1] : part.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
    if (!/^(https?:\/\/|mailto:)/i.test(href)) return <Fragment key={i}>{label}</Fragment>
    return (
      <a key={i} href={href} target="_blank" rel="noreferrer" className="font-semibold break-words underline underline-offset-4 hover:text-accent">
        {label}
      </a>
    )
  })
}

const ITEM = /^\s*(?:[-*•]|\d+[.)])\s+/

export default function Markdown({ text }: { text: string }) {
  // Odd parts are code; an unclosed fence is code that is still streaming
  return text.split(/^```/m).map((part, i) => {
    if (i % 2) {
      return (
        <pre key={i} data-lenis-prevent className="overflow-x-auto rounded-xl bg-bg p-4 text-sm leading-relaxed">
          <code>{part.replace(/^[^\n]*\n?/, '').trimEnd()}</code>
        </pre>
      )
    }
    return part.split(/\n{2,}/).filter((b) => b.trim()).map((block, j) => {
      const groups: { type: 'ul' | 'ol' | 'p'; lines: string[]; start: number }[] = []
      for (const line of block.trim().split('\n')) {
        const type = !ITEM.test(line) ? 'p' : /^\s*\d/.test(line) ? 'ol' : 'ul'
        const last = groups.at(-1)
        const clean = line.replace(ITEM, '').replace(/^#{1,6}\s+/, '')
        if (last?.type === type) last.lines.push(clean)
        else groups.push({ type, lines: [clean], start: Number(line.match(/\d+/)?.[0] ?? 1) })
      }
      return groups.map(({ type, lines, start }, k) => {
        const key = `${i}-${j}-${k}`
        if (type === 'p') return <p key={key} className="whitespace-pre-line">{inline(lines.join('\n'))}</p>
        const items = lines.map((l, n) => <li key={n}>{inline(l)}</li>)
        return type === 'ol' ? (
          <ol key={key} start={start} className="list-decimal space-y-1 pl-5">{items}</ol>
        ) : (
          <ul key={key} className="list-disc space-y-1 pl-5">{items}</ul>
        )
      })
    })
  })
}
