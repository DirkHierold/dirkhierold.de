const SceneKeys = {
  TestScene: "TestScene",
  Preloader: "Preloader",
  Loading: "Loading",
  MainMenu: "MainMenu",
  Game: "Game",
} as const;

type SceneKeys = (typeof SceneKeys)[keyof typeof SceneKeys];

export default SceneKeys;
