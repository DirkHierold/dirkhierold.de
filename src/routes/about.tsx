import { useDocumentMeta } from "@/hooks/use-document-meta"

export function About() {
  useDocumentMeta({ title: "About · Dirk Hierold" })
  return (
    <article className="flex flex-col items-start gap-8 py-8 md:flex-row">
      <img src="/dirk-avatar.jpg" alt="Dirk Hierold" className="w-full rounded-lg md:max-w-[281px] md:shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <h1 className="text-3xl font-semibold">About</h1>
        <p>Hi there! I'm Dirk, a passionate game developer with a deep fascination for artificial intelligence.</p>
        <p>
          As a father of two wonderful sons, I understand the importance of balance between family life and pursuing
          your passions.
        </p>
        <p>
          I believe in continuous learning and personal growth - the tech world never stops evolving, and neither
          should we.
        </p>
        <p>My journey spans game development, AI exploration, and always looking for new challenges to tackle.</p>
        <p>I'm excited to share my experiences, learnings, and discoveries on this digital journey.</p>
      </div>
    </article>
  )
}
