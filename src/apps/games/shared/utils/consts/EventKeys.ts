const EventKeys = {
  PointerDown: "pointerdown",
  PointerUp: "pointerup",
  PointerOver: "pointerover",
  PointerOut: "pointerout",
  Resize: "resize",
  Load: "load",
} as const;

type EventKeys = (typeof EventKeys)[keyof typeof EventKeys];

export default EventKeys;
