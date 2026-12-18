import { GAME_PALETTES, type GameTheme } from '@/game/palette';

export type SceneTheme = GameTheme;

const hex = (color: string): number => parseInt(color.slice(1), 16);

/** Monochrome glass scene; `background` matches the UI's --background so the header blends in. */
export type ScenePalette = {
  background: number;
  /** Faint tint of the glass bodies. */
  glass: number;
  /** Floors are a little more opaque than walls so the rolling surface stays readable. */
  floorOpacity: number;
  wallOpacity: number;
  edge: number;
  edgeOpacity: number;
  /** Strength of the marble's shadow on the glass floors. */
  shadowOpacity: number;
  /** Marble and goal ring: the only solid objects. */
  marble: number;
  hemisphere: number;
  sun: number;
  environment: number;
};

export const PALETTES: Record<SceneTheme, ScenePalette> = {
  light: {
    background: hex(GAME_PALETTES.light.background),
    glass: 0xd8e2ea,
    floorOpacity: 0.3,
    wallOpacity: 0.16,
    edge: 0x8f9ba6,
    edgeOpacity: 0.7,
    shadowOpacity: 0.22,
    marble: 0x111111,
    hemisphere: 0.6,
    sun: 0.8,
    environment: 0.7,
  },
  dark: {
    background: hex(GAME_PALETTES.dark.background),
    glass: 0x9aabb9,
    floorOpacity: 0.16,
    wallOpacity: 0.09,
    edge: 0x7d8993,
    edgeOpacity: 0.7,
    shadowOpacity: 0.6,
    marble: 0xf2f2f2,
    hemisphere: 0.5,
    sun: 0.7,
    environment: 0.5,
  },
};
