import { meta } from "@/apps/rescue/meta"
import { PhaserApp } from "@/phaser/phaser-app"

const load = () => import("@/apps/rescue/main")

export default function RescueApp() {
  return <PhaserApp title={meta.title} background="#87CEEB" load={load} />
}
