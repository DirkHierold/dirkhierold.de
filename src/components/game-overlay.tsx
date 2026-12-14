import type { ReactNode } from "react"
import { Keyboard, Smartphone, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { t } from "@/lib/messages"

const TONES = {
  primary: "bg-primary/10 text-primary",
  success: "bg-success/15 text-success",
  destructive: "bg-destructive/10 text-destructive",
} as const

export type GameScreen = {
  icon: LucideIcon
  tone: keyof typeof TONES
  title: string
  description: string
  action: string
  actionIcon: LucideIcon
}

type GameOverlayProps = {
  screen: GameScreen
  onAction: () => void
  /** Extra content between description and action, e.g. <TiltControlHints />. */
  children?: ReactNode
}

/** The start / win / game-over card every game shows over its playing field. */
export function GameOverlay({ screen, onAction, children }: GameOverlayProps) {
  const { icon: Icon, actionIcon: ActionIcon } = screen
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background/40 p-4 pb-safe-bottom backdrop-blur-sm">
      <Card className="w-full max-w-sm animate-pop">
        <CardHeader className="justify-items-center text-center">
          <div className={cn("mb-2 flex size-14 items-center justify-center rounded-full", TONES[screen.tone])}>
            <Icon className="size-7" aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl font-semibold">{screen.title}</CardTitle>
          <CardDescription>{screen.description}</CardDescription>
        </CardHeader>
        {children && <CardContent>{children}</CardContent>}
        <CardFooter>
          <Button size="lg" className="w-full" onClick={onAction} autoFocus>
            <ActionIcon data-icon="inline-start" />
            {screen.action}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

/** Control hints for tilt games: tilt on the phone, WASD / arrow keys on the desktop. */
export function TiltControlHints() {
  return (
    <div className="grid grid-cols-2 gap-2 text-xs">
      <ControlHint icon={Smartphone} title={t("hintPhone")} text={t("hintTilt")} />
      <ControlHint icon={Keyboard} title={t("hintDesktop")} text={t("hintKeys")} />
    </div>
  )
}

function ControlHint({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg bg-muted p-3 text-center">
      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
      <span className="font-semibold">{title}</span>
      <span className="text-muted-foreground">{text}</span>
    </div>
  )
}
