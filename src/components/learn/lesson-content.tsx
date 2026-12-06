import { RichText } from '@payloadcms/richtext-lexical/react'

import { VideoEmbed } from '@/components/video-embed'
import type { LessonView } from '@/lib/data/learn-views'

export function LessonContent({ lesson }: { lesson: LessonView['lesson'] }) {
  if (lesson.type === 'video') {
    return (
      <div className="flex flex-col gap-4">
        {lesson.videoEmbedUrl && (
          <VideoEmbed src={lesson.videoEmbedUrl} title={lesson.title} className="rounded-xl" />
        )}
        {lesson.videoDescription && (
          <p className="whitespace-pre-line text-base text-zinc-700">{lesson.videoDescription}</p>
        )}
      </div>
    )
  }
  return lesson.content ? (
    <div className="prose prose-zinc max-w-none">
      <RichText data={lesson.content} />
    </div>
  ) : null
}
