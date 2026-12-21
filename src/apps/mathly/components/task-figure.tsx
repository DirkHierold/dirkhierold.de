import type { ReactNode } from "react"

import { locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// The picture data a grade 5 task carries (engine/grade5.js): with the task, and again after a wrong answer.
type Row = { parts: number; shaded: number }
export type Figure =
  | { kind: "pie"; parts: number; shaded: number; count?: boolean }
  | { kind: "bars"; rows: Row[]; count?: boolean }
  | { kind: "numberline"; from: number; to: number; step: number; mark: number; labels: number[]; target?: number; count?: boolean }
  | { kind: "rect"; a: number; b: number; unit: string; show?: "perimeter" | "area"; unknown?: "b" }
  | { kind: "cuboid"; a: number; b: number; c: number; unit: string; show?: "volume" | "surface" }
  | { kind: "columns"; values: number[]; mean: number }

const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 })
const length = (value: number, unit: string) => `${number.format(value)} ${unit}`

// One SVG for every picture: lines in the text colour, the shaded or highlighted part in the topic colour.
export function TaskFigure({ figure, color, label, className }: { figure: Figure; color: string; label: string; className?: string }) {
  const [width, height, body] = draw(figure, color)
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className={cn("block size-full overflow-visible stroke-foreground text-foreground", className)}
      fill="none"
      strokeWidth={1.5}
      strokeLinejoin="round"
      fontSize={12}
    >
      {body}
    </svg>
  )
}

const Label = ({ x, y, children, anchor = "middle", className }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end"; className?: string }) => (
  <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" className={cn("fill-current stroke-none font-medium", className)}>
    {children}
  </text>
)

function draw(figure: Figure, color: string): [number, number, ReactNode] {
  if (figure.kind === "pie") return pie(figure, color)
  if (figure.kind === "bars") return bars(figure, color)
  if (figure.kind === "numberline") return numberLine(figure, color)
  if (figure.kind === "rect") return rect(figure, color)
  if (figure.kind === "cuboid") return cuboid(figure, color)
  return columns(figure, color)
}

function pie({ parts, shaded, count }: Extract<Figure, { kind: "pie" }>, color: string): [number, number, ReactNode] {
  const r = 54
  const point = (index: number, radius = r) => {
    const angle = (index / parts) * 2 * Math.PI - Math.PI / 2
    return [60 + radius * Math.cos(angle), 60 + radius * Math.sin(angle)]
  }
  return [120, 120, (
    <>
      {Array.from({ length: parts }, (_, index) => {
        const [x1, y1] = point(index)
        const [x2, y2] = point(index + 1)
        const [lx, ly] = point(index + 0.5, r * 0.6)
        return (
          <g key={index}>
            <path d={`M60 60 L${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2} Z`} fill={index < shaded ? color : "none"} />
            {count && index < shaded && <Label x={lx} y={ly} className="fill-background">{index + 1}</Label>}
          </g>
        )
      })}
    </>
  )]
}

function bars({ rows, count }: Extract<Figure, { kind: "bars" }>, color: string): [number, number, ReactNode] {
  const labelled = rows.length > 1
  const left = labelled ? 44 : 0
  const width = 240
  const rowHeight = rows.length > 2 ? 22 : 30
  const gap = 10
  return [left + width, rows.length * (rowHeight + gap) - gap, (
    <>
      {rows.map(({ parts, shaded }, row) => {
        const y = row * (rowHeight + gap)
        const cell = width / parts
        return (
          <g key={row}>
            {labelled && <Label x={left - 10} y={y + rowHeight / 2} anchor="end">{`${shaded}/${parts}`}</Label>}
            {Array.from({ length: parts }, (_, index) => (
              <g key={index}>
                <rect x={left + index * cell} y={y} width={cell} height={rowHeight} fill={index < shaded ? color : "none"} />
                {count && index < shaded && parts <= 16 && (
                  <Label x={left + (index + 0.5) * cell} y={y + rowHeight / 2} className="fill-background">{index + 1}</Label>
                )}
              </g>
            ))}
          </g>
        )
      })}
    </>
  )]
}

function numberLine({ from, to, step, mark, labels, target, count }: Extract<Figure, { kind: "numberline" }>, color: string): [number, number, ReactNode] {
  const x = (value: number) => 20 + ((value - from) / (to - from)) * 260
  const ticks = Math.round((to - from) / step)
  const markX = x(mark)
  return [300, 76, (
    <>
      <line x1={10} y1={44} x2={290} y2={44} />
      {Array.from({ length: ticks + 1 }, (_, index) => {
        const value = from + index * step
        const major = labels.some((label) => Math.abs(label - value) < step / 2)
        return <line key={index} x1={x(value)} y1={major ? 36 : 40} x2={x(value)} y2={major ? 52 : 48} />
      })}
      {labels.map((label) => (
        <Label key={label} x={x(label)} y={66}>{number.format(label)}</Label>
      ))}
      {count && (
        <>
          <line x1={x(from)} y1={44} x2={markX} y2={44} stroke={color} strokeWidth={5} strokeLinecap="round" />
          {Array.from({ length: Math.round((mark - from) / step) }, (_, index) => (
            <Label key={index} x={x(from + (index + 0.5) * step)} y={30} className="text-[10px]">{index + 1}</Label>
          ))}
        </>
      )}
      <path d={`M${markX} 40 l-6 -12 h12 Z`} fill={color} stroke="none" />
      {target !== undefined && (
        <>
          <path d={`M${markX} 26 Q${(markX + x(target)) / 2} 4 ${x(target)} 26`} className="stroke-success" strokeDasharray="3 3" />
          <circle cx={x(target)} cy={44} r={5} className="fill-success stroke-none" />
          <Label x={x(target)} y={66} className="fill-success font-semibold">{number.format(target)}</Label>
        </>
      )}
    </>
  )]
}

function rect({ a, b, unit, show, unknown }: Extract<Figure, { kind: "rect" }>, color: string): [number, number, ReactNode] {
  const scale = Math.min(180 / a, 110 / b)
  const w = a * scale
  const h = b * scale
  const x0 = 40
  const y0 = 16
  const grid = show === "area" && a <= 20 && b <= 20
  const sideB = unknown === "b" ? "b = ?" : length(b, unit)
  const highlight = show === "perimeter"
  return [x0 + w + 80, y0 + h + 32, (
    <>
      <rect x={x0} y={y0} width={w} height={h} fill={show === "area" ? color : "none"} fillOpacity={0.35} stroke={highlight ? color : undefined} strokeWidth={highlight ? 4 : 1.5} />
      {grid && Array.from({ length: a - 1 }, (_, index) => (
        <line key={`v${index}`} x1={x0 + (index + 1) * scale} y1={y0} x2={x0 + (index + 1) * scale} y2={y0 + h} strokeWidth={0.6} />
      ))}
      {grid && Array.from({ length: b - 1 }, (_, index) => (
        <line key={`h${index}`} x1={x0} y1={y0 + (index + 1) * scale} x2={x0 + w} y2={y0 + (index + 1) * scale} strokeWidth={0.6} />
      ))}
      <Label x={x0 + w / 2} y={y0 + h + 16}>{length(a, unit)}</Label>
      <Label x={x0 + w + 8} y={y0 + h / 2} anchor="start" className={unknown ? "font-semibold" : undefined}>{sideB}</Label>
      {highlight && (
        <>
          <Label x={x0 + w / 2} y={y0 - 9}>{length(a, unit)}</Label>
          <Label x={x0 - 8} y={y0 + h / 2} anchor="end">{length(b, unit)}</Label>
        </>
      )}
    </>
  )]
}

function cuboid({ a, b, c, unit, show }: Extract<Figure, { kind: "cuboid" }>, color: string): [number, number, ReactNode] {
  // Oblique view: width a to the right, height c upwards, depth b at 45° and half length.
  const depth = b * 0.5 * Math.SQRT1_2
  const scale = Math.min(170 / (a + depth), 110 / (c + depth))
  const [w, h, d] = [a * scale, c * scale, depth * scale]
  const x0 = 30
  const y0 = 10 + d
  const front = `M${x0} ${y0} h${w} v${h} h${-w} Z`
  const top = `M${x0} ${y0} l${d} ${-d} h${w} l${-d} ${d} Z`
  const side = `M${x0 + w} ${y0} l${d} ${-d} v${h} l${-d} ${d} Z`
  // Volume fills the solid evenly; surface tells the three visible faces apart.
  const opacity = show === "surface" ? { front: 0.55, top: 0.2, side: 0.35 } : { front: 0.35, top: 0.35, side: 0.35 }
  return [x0 + w + d + 70, y0 + h + 26, (
    <>
      {(["front", "top", "side"] as const).map((face) => (
        <path key={face} d={{ front, top, side }[face]} fill={show ? color : "none"} fillOpacity={opacity[face]} />
      ))}
      <Label x={x0 + w / 2} y={y0 + h + 14}>{length(a, unit)}</Label>
      <Label x={x0 + w + d + 8} y={y0 - d + h / 2} anchor="start">{length(c, unit)}</Label>
      <Label x={x0 + w + d / 2 + 8} y={y0 + h - d / 2 + 6} anchor="start" className="text-[10px]">{length(b, unit)}</Label>
    </>
  )]
}

function columns({ values, mean }: Extract<Figure, { kind: "columns" }>, color: string): [number, number, ReactNode] {
  const top = Math.max(...values)
  const scale = 100 / top
  const width = 240 / values.length
  const base = 120
  return [250, 136, (
    <>
      <line x1={0} y1={base} x2={250} y2={base} />
      {values.map((value, index) => (
        <g key={index}>
          <rect x={index * width + width * 0.2 + 5} y={base - value * scale} width={width * 0.6} height={value * scale} fill={color} fillOpacity={0.6} />
          <Label x={index * width + width / 2 + 5} y={base - value * scale - 8}>{number.format(value)}</Label>
        </g>
      ))}
      <line x1={0} y1={base - mean * scale} x2={250} y2={base - mean * scale} className="stroke-success" strokeWidth={2.5} strokeDasharray="6 4" />
      <Label x={248} y={base + 9} anchor="end" className="fill-success font-semibold">{`⌀ ${number.format(mean)}`}</Label>
    </>
  )]
}
