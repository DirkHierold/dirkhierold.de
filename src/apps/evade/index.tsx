import { meta } from "@/apps/evade/meta"
import { PhaserApp } from "@/phaser/phaser-app"

const load = () => import("@/apps/evade/main")

export default function EvadeApp() {
  return <PhaserApp title={meta.title} background="#87CEEB" load={load} />
}
