import { meta } from "@/apps/prototype/meta"
import { PhaserApp } from "@/phaser/phaser-app"

const load = () => import("@/apps/prototype/main")

export default function PrototypeApp() {
  return <PhaserApp title={meta.title} background="#000000" load={load} />
}
