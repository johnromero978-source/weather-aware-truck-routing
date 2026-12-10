import './Notice.css'

interface NoticeProps {
  kind: 'empty' | 'error'
  title: string
  children: string
}

/** Sidebar message for the empty and error states. */
export function Notice({ kind, title, children }: NoticeProps) {
  return (
    <div className={`notice notice--${kind}`} role={kind === 'error' ? 'alert' : undefined}>
      <strong>{title}</strong>
      <p>{children}</p>
    </div>
  )
}
