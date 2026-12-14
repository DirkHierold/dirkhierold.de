const AudioKeys = {
  BG_Music: "bgMusic",
} as const;

type AudioKeys = (typeof AudioKeys)[keyof typeof AudioKeys];

export default AudioKeys;
