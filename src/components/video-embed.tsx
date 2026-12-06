import { cn } from 'cn'

export function VideoEmbed({
  src,
  title,
  className,
}: {
  src: string
  title: string
  className?: string
}) {
  return (
    <div className={cn('aspect-video overflow-hidden rounded-lg bg-zinc-900', className)}>
      <iframe
        title={title}
        src={src}
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        loading="lazy"
        className="size-full border-0"
      />
    </div>
  )
}
