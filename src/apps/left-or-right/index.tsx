import { meta } from "@/apps/left-or-right/meta"
import { PhaserApp } from "@/phaser/phaser-app"

const load = () => import("@/apps/left-or-right/main")

export default function LeftOrRightApp() {
  return <PhaserApp title={meta.title} background="#87CEEB" load={load} />
}
