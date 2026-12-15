import { meta } from "@/apps/dash/meta"
import { PhaserApp } from "@/phaser/phaser-app"

const load = () => import("@/apps/dash/main")

export default function DashApp() {
  return <PhaserApp title={meta.title} background="#e0f7fa" load={load} />
}
