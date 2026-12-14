import { useDocumentMeta } from "@/hooks/use-document-meta"
import { t } from "@/lib/messages"

export function About() {
  useDocumentMeta({ title: `${t("aboutTitle")} · Dirk Hierold` })
  return (
    <article className="flex flex-col items-start gap-8 py-8 md:flex-row">
      <img src="/dirk-avatar.jpg" alt="Dirk Hierold" className="w-full rounded-lg md:max-w-[281px] md:shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <h1 className="text-3xl font-semibold">{t("aboutTitle")}</h1>
        {(["about1", "about2", "about3", "about4", "about5"] as const).map((key) => (
          <p key={key}>{t(key)}</p>
        ))}
      </div>
    </article>
  )
}
