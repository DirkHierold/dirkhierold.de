import Phaser from "phaser";
import { DirectionKeys } from "@/apps/games/shared/utils/consts/DirectionKeys";
import EventKeys from "@/apps/games/shared/utils/consts/EventKeys";
import SceneKeys from "@/apps/games/shared/utils/consts/SceneKeys";
import Enemies from "@/apps/games/shared/Enemy";
import Player from "@/apps/games/shared/Player";
import Targets from "@/apps/games/shared/Targets";
import Obstacles from "@/apps/games/shared/Obstacles";
import { AlignGrid } from "@/apps/games/shared/utils/AlignGrid";
import { Button } from "@/apps/games/shared/utils/Button";
import MousePlayerController from "@/apps/games/shared/utils/MousePlayerController";
import { t } from '@/apps/games/lib/i18n';

export default class GameScene extends Phaser.Scene {
  private gameWidth = 0;
  private gameHeight = 0;

  private targets!: Targets;

  private asteroids!: Enemies;
  private trees!: Obstacles;

  private player!: Player;

  private gameOver!: boolean;

  private grid!: AlignGrid;
  private menuGrid!: AlignGrid;

  private bgMusic!: Phaser.Sound.BaseSound;
  private musicOn: boolean = false;

  private level: number = 0;
  private maxLevel: number = 4;
  private lastTargetReached: boolean = false;
  private targetIndex: number = 0;
  private dieCounter: number = 0;
  private deathText!: Phaser.GameObjects.Text;
  private playerController!: MousePlayerController; // Declare the controller

  constructor() {
    console.log("constructor");
    super(SceneKeys.Game);
  }

  init(data: { music: Phaser.Sound.BaseSound; level: number }) {
    console.log("init", data);

    this.gameOver = false;

    this.gameWidth = this.game.scale.width;
    this.gameHeight = this.game.scale.height;

    // Music
    this.bgMusic = data.music;
    this.musicOn = this.registry.get("musicOn");

    this.level = data.level;
    this.lastTargetReached = false;

    this.menuGrid = new AlignGrid(
      this,
      0,
      0,
      this.gameWidth,
      this.gameHeight,
      11,
      15,
      false
    );
  }

  create() {
    console.log("Game Scene create");

    // MusicToggle Button
    const musicOnButton = new Button(0, 0, t('music'), this, () => { });
    musicOnButton.on(EventKeys.PointerUp, () => {
      this.musicOn = !this.musicOn;
      this.registry.set("musicOn", this.musicOn);
      if (this.musicOn) {
        this.bgMusic.resume();
      } else {
        this.bgMusic.pause();
      }
    });
    this.menuGrid.placeAtIndexAndScale(9, musicOnButton, 2, 1);

    // Back Button
    const backButton = new Button(0, 0, t('back'), this, () => { });
    backButton.on(EventKeys.PointerUp, () => {
      this.dieCounter = 0;
      this.scene.start(SceneKeys.MainMenu);
    });
    this.menuGrid.placeAtIndexAndScale(0, backButton, 2, 1);

    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      font: "20px Arial",
      align: "center",
    };

    // Leveltext
    const levelText = this.add.text(
      0,
      0,
      "Level: " +
      (this.level < this.maxLevel ? this.level : this.maxLevel) +
      "/" +
      this.maxLevel,
      style
    );
    this.menuGrid.placeAtIndexAndScale(3, levelText, 2, 1);

    this.deathText = this.add.text(0, 0, t('death', { n: this.dieCounter }), style);
    this.menuGrid.placeAtIndexAndScale(6, this.deathText, 2, 1);

    switch (this.level) {
      case 1: {
        // Grid
        this.grid = new AlignGrid(
          this,
          0,
          this.gameHeight / 15,
          this.gameWidth,
          (this.gameHeight * 14) / 15,
          3,
          3
        );

        // Create green background rectangle and place it using grid logic
        const gridBg1 = this.add.rectangle(0, 0, this.grid.width, this.grid.height, 0x008000)
          .setOrigin(0, 0)
          .setDepth(-10);
        this.grid.placeAtIndexAndScale(0, gridBg1, this.grid.columns, this.grid.rows);

        // WorldBounds
        this.grid.placeAtIndexAndScale(0, this.physics.world, 3, 3);
        // Player
        this.player = new Player(this);
        this.grid.placeAtIndexAndScale(6, this.player, 1, 1);

        // Targets
        this.targets = new Targets(this);
        const target1 = this.targets.addTarget(0, 0);

        this.grid.placeAtIndexAndScale(0, target1, 1, 1);
        this.targetIndex = 6;

        // Trees
        this.trees = new Obstacles(this);
        const trees1 = [this.trees.addBlock(0, 0, 50, 50),
        this.trees.addBlock(0, 0, 50, 50),
        this.trees.addBlock(0, 0, 50, 50),
        this.trees.addBlock(0, 0, 50, 50)
        ]
        this.grid.placeAtIndexAndScale(1, trees1[0], 1, 1);
        this.grid.placeAtIndexAndScale(2, trees1[1], 1, 1);
        this.grid.placeAtIndexAndScale(7, trees1[2], 1, 1);
        this.grid.placeAtIndexAndScale(8, trees1[3], 1, 1);


        // Asteroids
        this.asteroids = new Enemies(this);
        const asteroid1 = this.asteroids.addEnemyWithDirection(DirectionKeys.Right);
        this.grid.placeAtIndexAndScale(4, asteroid1, 1, 1);
        break;
      }
      case 2: {
        // Grid
        this.grid = new AlignGrid(
          this,
          0,
          this.gameHeight / 15,
          this.gameWidth,
          (this.gameHeight * 14) / 15,
          5,
          7
        );
        // Create green background rectangle and place it using grid logic
        const gridBg2 = this.add.rectangle(0, 0, this.grid.width, this.grid.height, 0x008000)
          .setOrigin(0, 0)
          .setDepth(-10);
        this.grid.placeAtIndexAndScale(0, gridBg2, this.grid.columns, this.grid.rows);

        // WorldBounds
        this.grid.placeAtIndexAndScale(0, this.physics.world, 5, 7);
        // Player
        this.player = new Player(this);
        this.grid.placeAtIndexAndScale(30, this.player, 1, 1);

        // Targets
        this.targets = new Targets(this);
        const target2 = this.targets.addTarget(0, 0);
        this.grid.placeAtIndexAndScale(4, target2, 1, 1);
        this.targetIndex = 30;

        // Trees
        this.trees = new Obstacles(this);
        const trees2 = [
          this.trees.addBlock(0, 0, 50, 50),
          this.trees.addBlock(0, 0, 50, 50),
          this.trees.addBlock(0, 0, 50, 50),
          this.trees.addBlock(0, 0, 50, 50),

          this.trees.addBlock(0, 0, 50, 50),
          this.trees.addBlock(0, 0, 50, 50),
          this.trees.addBlock(0, 0, 50, 50),
          this.trees.addBlock(0, 0, 50, 50),
          this.trees.addBlock(0, 0, 50, 50),
          this.trees.addBlock(0, 0, 50, 50),
        ]
        this.grid.placeAtIndexAndScale(1, trees2[0], 1, 1);
        this.grid.placeAtIndexAndScale(16, trees2[1], 1, 1);
        this.grid.placeAtIndexAndScale(21, trees2[2], 1, 1);
        this.grid.placeAtIndexAndScale(26, trees2[3], 1, 1);
        this.grid.placeAtIndexAndScale(31, trees2[4], 1, 1);
        this.grid.placeAtIndexAndScale(3, trees2[5], 1, 1);
        this.grid.placeAtIndexAndScale(8, trees2[6], 1, 1);
        this.grid.placeAtIndexAndScale(13, trees2[7], 1, 1);
        this.grid.placeAtIndexAndScale(18, trees2[8], 1, 1);
        this.grid.placeAtIndexAndScale(33, trees2[9], 1, 1);

        // Asteroids
        this.asteroids = new Enemies(this);
        const asteroidA = this.asteroids.addEnemyWithDirection(DirectionKeys.Right);
        const asteroidB = this.asteroids.addEnemyWithDirection(DirectionKeys.Down);
        const asteroidC = this.asteroids.addEnemyWithDirection(DirectionKeys.Right);
        this.grid.placeAtIndexAndScale(10, asteroidA, 1, 1);
        this.grid.placeAtIndexAndScale(22, asteroidB, 1, 1);
        this.grid.placeAtIndexAndScale(22, asteroidC, 1, 1);
        asteroidA.setDepth && asteroidA.setDepth(3);
        asteroidB.setDepth && asteroidB.setDepth(3);
        asteroidC.setDepth && asteroidC.setDepth(3);
        break;
      }
      case 3: {
        this.grid = new AlignGrid(
          this,
          0,
          this.gameHeight / 15,
          this.gameWidth,
          (this.gameHeight * 14) / 15,
          11,
          11
        );
        // Create green background rectangle and place it using grid logic
        const gridBg3 = this.add.rectangle(0, 0, this.grid.width, this.grid.height, 0x008000)
          .setOrigin(0, 0)
          .setDepth(-10);
        this.grid.placeAtIndexAndScale(0, gridBg3, this.grid.columns, this.grid.rows);

        // WorldBounds
        this.grid.placeAtIndexAndScale(0, this.physics.world, 11, 11);

        // Player
        this.player = new Player(this);
        this.grid.placeAtIndexAndScale(60, this.player, 1, 1);

        // Targets
        this.targets = new Targets(this);

        const target3 = [
          this.targets.addTarget(0, 0),
          this.targets.addTarget(0, 0),
          this.targets.addTarget(0, 0),
          this.targets.addTarget(0, 0),
          this.targets.addTarget(0, 0),
          this.targets.addTarget(0, 0),
          this.targets.addTarget(0, 0),
          this.targets.addTarget(0, 0)
        ];
        this.grid.placeAtIndexAndScale(0, target3[0], 1, 1);
        this.grid.placeAtIndexAndScale(10, target3[1], 1, 1);
        this.grid.placeAtIndexAndScale(110, target3[2], 1, 1);
        this.grid.placeAtIndexAndScale(120, target3[3], 1, 1);
        this.grid.placeAtIndexAndScale(24, target3[4], 1, 1);
        this.grid.placeAtIndexAndScale(30, target3[5], 1, 1);
        this.grid.placeAtIndexAndScale(90, target3[6], 1, 1);
        this.grid.placeAtIndexAndScale(96, target3[7], 1, 1);

        this.targetIndex = 60;

        // Asteroids
        this.asteroids = new Enemies(this);
        const asteroids3 = [
          this.asteroids.addEnemyWithDirection(DirectionKeys.Right),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Down),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Up),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Left),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Right),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Down),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Up),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Left)
        ];
        this.grid.placeAtIndexAndScale(12, asteroids3[0], 1, 1);
        this.grid.placeAtIndexAndScale(20, asteroids3[1], 1, 1);
        this.grid.placeAtIndexAndScale(100, asteroids3[2], 1, 1);
        this.grid.placeAtIndexAndScale(108, asteroids3[3], 1, 1);
        this.grid.placeAtIndexAndScale(36, asteroids3[4], 1, 1);
        this.grid.placeAtIndexAndScale(40, asteroids3[5], 1, 1);
        this.grid.placeAtIndexAndScale(80, asteroids3[6], 1, 1);
        this.grid.placeAtIndexAndScale(84, asteroids3[7], 1, 1);
        asteroids3.forEach(a => a.setDepth && a.setDepth(3));

        // Trees
        this.trees = new Obstacles(this);
        [2, 4, 5, 6, 8, 22, 26, 27, 28, 32, 44, 46, 48, 50, 52, 54, 55, 57, 63, 65, 66, 68, 70, 72, 74, 76, 88, 92, 93, 94, 98, 112, 114, 115, 116, 118].forEach(idx =>
          this.grid.placeAtIndexAndScale(idx, this.trees.addBlock(0, 0, 50, 50), 1, 1)
        );
        this.trees.setDepth && this.trees.setDepth(1);
        break;
      }
      case 4: {
        this.grid = new AlignGrid(
          this,
          0,
          this.gameHeight / 15,
          this.gameWidth,
          (this.gameHeight * 14) / 15,
          11,
          11
        );

        // Create green background rectangle and place it using grid logic
        const gridBg4 = this.add.rectangle(0, 0, this.grid.width, this.grid.height, 0x008000)
          .setOrigin(0, 0)
          .setDepth(-10);
        this.grid.placeAtIndexAndScale(0, gridBg4, this.grid.columns, this.grid.rows);

        // WorldBounds
        this.grid.placeAtIndexAndScale(0, this.physics.world, 11, 11);

        // Player
        this.player = new Player(this);
        this.grid.placeAtIndexAndScale(60, this.player, 1, 1);

        // Targets
        this.targets = new Targets(this);
        const target4 = [
          this.targets.addTarget(0, 0),
          this.targets.addTarget(0, 0),
          this.targets.addTarget(0, 0),
          this.targets.addTarget(0, 0),
        ]
        this.grid.placeAtIndexAndScale(12, target4[0], 1, 1);
        this.grid.placeAtIndexAndScale(20, target4[1], 1, 1);
        this.grid.placeAtIndexAndScale(100, target4[2], 1, 1);
        this.grid.placeAtIndexAndScale(108, target4[3], 1, 1);
        this.targetIndex = 60;

        // Asteroids
        this.asteroids = new Enemies(this);
        const asteroids4 = [
          this.asteroids.addEnemyWithDirection(DirectionKeys.Right),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Down),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Up),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Left),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Right),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Down),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Up),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Left),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Right),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Down),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Up),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Left),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Right),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Down),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Up),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Left),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Left),
          this.asteroids.addEnemyWithDirection(DirectionKeys.Up)
        ];
        [0, 3, 33, 36, 7, 10, 40, 43, 77, 80, 110, 113, 84, 87, 117, 120, 65, 115].forEach((idx, i) => {
          this.grid.placeAtIndexAndScale(idx, asteroids4[i], 1, 1);
          asteroids4[i].setDepth && asteroids4[i].setDepth(3);
        });

        // Trees
        this.trees = new Obstacles(this);
        [44, 46, 47, 4, 26, 37, 6, 28, 39, 51, 52, 54, 66, 68, 69, 81, 92, 114, 73, 74, 76, 83, 94, 116].forEach(
          idx => this.grid.placeAtIndexAndScale(idx, this.trees.addBlock(0, 0, 50, 50), 1, 1)
        );
        this.trees.setDepth && this.trees.setDepth(1);
        break;
      }
      default: {
        this.grid = new AlignGrid(
          this,
          0,
          this.gameHeight / 15,
          this.gameWidth,
          (this.gameHeight * 14) / 15,
          11,
          11
        );

        // Create green background rectangle and place it using grid logic
        const gridBgDefault = this.add.rectangle(0, 0, this.grid.width, this.grid.height, 0x008000)
          .setOrigin(0, 0)
          .setDepth(-10);
        this.grid.placeAtIndexAndScale(0, gridBgDefault, this.grid.columns, this.grid.rows);

        // WorldBounds
        this.grid.placeAtIndexAndScale(0, this.physics.world, 11, 11);

        // Player
        this.player = new Player(this);
        this.grid.placeAtIndexAndScale(60, this.player, 1, 1);

        this.trees = new Obstacles(this);
        this.asteroids = new Enemies(this);
        this.targets = new Targets(this);

        let endTextString = "";
        if (this.dieCounter === 0) {
          endTextString = "You are the best\nsquare in the world!";
        } else {
          endTextString = "Next time\ndon't die square!";
        }
        const endText = this.add.text(0, 0, endTextString, style);
        this.grid.placeAtIndexAndScale(67, endText, 9, 5);
        break;
      }
    }

    // Player hit by asteroid?
    this.physics.add.overlap(
      this.player,
      this.asteroids,
      this.collideWithEnemy,
      undefined,
      this
    );

    // Target reached?
    this.physics.add.overlap(
      this.player,
      this.targets,
      this.targetReached,
      undefined,
      this
    );

    this.physics.add.overlap(
      this.asteroids,
      this.trees,
      this.asteroidOverlapTree
    );
    this.physics.add.collider(this.player, this.trees);

    //turn on the lines for testing and layout
    // this.menuGrid.showNumbers();
    // this.grid.showNumbers();

    // Instantiate the controller and pass the player
    this.playerController = new MousePlayerController(this, this.player);
  }

  // Fix overlap/collider callback signatures for Phaser 3 ArcadePhysicsCallback
  private asteroidOverlapTree(
    object1: unknown,
    _object2: unknown
  ): void {
    // asteroid hits tree
    const asteroid = object1 as Phaser.Physics.Arcade.Image;
    const asteroidBody = asteroid.body as Phaser.Physics.Arcade.Body;
    if (asteroidBody) {
      asteroidBody.setVelocity(-asteroidBody.velocity.x, -asteroidBody.velocity.y);
    }
  }

  update() {
    if (this.gameOver) return;

    // Control
    this.targets.changeDirection(this.player);
    this.asteroids.changeDirection(this.player);
  }

  private targetReached(
    _object1: unknown,
    object2: unknown
  ): void {
    // Target reached!
    console.log("Target reached!");
    (object2 as Phaser.GameObjects.GameObject).destroy();
    if (this.targets.getLength() === 0 && !this.lastTargetReached) {
      const lastTarget = this.targets.addTarget(0, 0);
      this.grid.placeAtIndexAndScale(this.targetIndex, lastTarget, 1, 1);
      this.lastTargetReached = true;
    } else if (this.targets.getLength() === 0 && this.lastTargetReached) {
      this.restart(true);
    }
  }

  private collideWithEnemy(
    object1: unknown,
    _object2: unknown
  ): void {
    // Player hit by enemy
    const player = object1 as Phaser.Types.Physics.Arcade.ImageWithDynamicBody;
    player.setTint(0xff0000);
    this.dieCounter++;
    this.deathText.setText(t('death', { n: this.dieCounter }));
    this.menuGrid.placeAtIndexAndScale(6, this.deathText, 2, 1);
    this.restart(false);
  }

  private restart(newLevel: boolean) {
    this.physics.pause();
    this.cameras.main.shake(
      undefined,
      undefined,
      undefined,
      (_camera: Phaser.Cameras.Scene2D.Camera, progress: number) => {
        if (progress === 1) {
          // Important: Destroy the controller when the game is over
          if (this.playerController) {
            this.playerController.destroy();
          }
          this.scene.restart({
            music: this.bgMusic,
            level: newLevel ? ++this.level : this.level,
          });
        }
      }
    );
  }
}
