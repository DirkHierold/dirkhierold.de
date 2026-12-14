import Phaser from "phaser";
import { Button } from "@/apps/games/shared/utils/Button";
import Player from "@/apps/games/shared/Player";
import Targets from "@/apps/games/shared/Targets";
import Enemies from "@/apps/games/shared/Enemy";
import { storageKey } from "@/lib/storage";

const HIGHSCORE_KEY = storageKey("games", "evade-highscore");
const ALLTIME_KEY = storageKey("games", "evade-alltime");
import MousePlayerController from "@/apps/games/shared/utils/MousePlayerController"; // Import the new controller
import { t } from '@/apps/games/lib/i18n';


export default class GameScene extends Phaser.Scene {
    private player!: Player;
    private targets!: Targets;
    private target!: Phaser.Types.Physics.Arcade.ImageWithDynamicBody;
    private enemies!: Enemies;
    private score: number = 0;
    private highscore: number = 0;
    private alltime: number = 0;
    private scoreText!: Phaser.GameObjects.Text;
    private highscoreText!: Phaser.GameObjects.Text;
    private alltimeText!: Phaser.GameObjects.Text;

    private gameOver: boolean = false;
    private newGameButton!: Button;
    private playerController!: MousePlayerController; // Declare the controller


    constructor() {
        super("GameScene");
    }

    preload() {
    }

    create() {
        // Score UI - centered horizontally and vertically, all 28px
        const centerX = this.game.scale.width / 2;
        const blockHeight = 28 + 20 + 28 + 12 + 28; // all 28px + spacing
        const startY = (this.game.scale.height - blockHeight) / 2;

        const style: Phaser.Types.GameObjects.Text.TextStyle = {
            fontFamily: "Arial",
            color: "#000",
            fontSize: "28px",
            align: "center",
        };

        this.scoreText = this.add.text(centerX, startY, t('score', { n: 0 }), style)
            .setOrigin(0.5, 0)
            .setDepth(10);

        this.score = 0
        this.highscore = Number(localStorage.getItem(HIGHSCORE_KEY)) || 0;
        this.alltime = Number(localStorage.getItem(ALLTIME_KEY)) || 0;

        this.highscoreText = this.add.text(centerX, startY + 28 + 12, t('highscore', { n: this.highscore }), style)
            .setOrigin(0.5, 0)
            .setDepth(10);

        this.alltimeText = this.add.text(centerX, startY + 28 + 12 + 28 + 12, t('alltime', { n: this.alltime }), style)
            .setOrigin(0.5, 0)
            .setDepth(10);

        // Player
        this.player = new Player(this);
        this.player.setDepth(30)

        // Instantiate the controller and pass the player
        this.playerController = new MousePlayerController(this, this.player);

        // Target
        this.targets = new Targets(this);
        this.target = this.targets.addTarget(0, 0);
        this.target.setDepth(30);
        this.placeTarget();

        // Enemies group
        this.enemies = new Enemies(this);
        this.enemies.setDepth(30);
        this.spawnEnemy();

        // Collisions
        this.physics.add.overlap(this.player, this.target, this.handleTargetReached, undefined, this);
        // Remove default Arcade overlap for player/enemy
        // this.physics.add.overlap(this.player, this.enemies, this.handlePlayerHit, undefined, this);

        // Use custom pixel-perfect collision in update()
    }

    update() {
        if (this.gameOver) return;

        // Pixel-perfect collision check between player and each enemy
        let hit = false;
        this.enemies.getChildren().forEach((enemyObj) => {
            const enemy = enemyObj as Phaser.Physics.Arcade.Image;
            if (
                enemy.active &&
                this.player.active &&
                this.player.visible &&
                enemy.visible &&
                this.pixelPerfectOverlap(this.player, enemy)
            ) {
                hit = true;
            }
        });
        if (hit) {
            this.handlePlayerHit();
            return;
        }

        // Pixel-perfect collision check between player and target
        if (
            this.player.active &&
            this.target.active &&
            this.player.visible &&
            this.target.visible &&
            this.pixelPerfectOverlap(this.player, this.target)
        ) {
            this.handleTargetReached();
        }

        this.enemies.changeDirection(this.player);
        this.targets.changeDirection(this.player);
    }

    // Pixel-perfect collision using alpha channel
    private pixelPerfectOverlap(
        imgA: Phaser.Physics.Arcade.Image,
        imgB: Phaser.Physics.Arcade.Image
    ): boolean {
        // Get bounds intersection
        const boundsA = imgA.getBounds();
        const boundsB = imgB.getBounds();
        if (!Phaser.Geom.Intersects.RectangleToRectangle(boundsA, boundsB)) {
            return false;
        }

        // Create temporary canvas for both images
        const width = Math.floor(Math.min(boundsA.right, boundsB.right) - Math.max(boundsA.left, boundsB.left));
        const height = Math.floor(Math.min(boundsA.bottom, boundsB.bottom) - Math.max(boundsA.top, boundsB.top));
        if (width <= 0 || height <= 0) return false;

        // Get texture frames
        const frameA = imgA.texture.getSourceImage() as HTMLImageElement;
        const frameB = imgB.texture.getSourceImage() as HTMLImageElement;

        // Create offscreen canvases
        const canvasA = document.createElement("canvas");
        canvasA.width = width;
        canvasA.height = height;
        const ctxA = canvasA.getContext("2d")!;
        const sxA = Math.max(boundsB.left - boundsA.left, 0);
        const syA = Math.max(boundsB.top - boundsA.top, 0);
        ctxA.drawImage(
            frameA,
            sxA * (frameA.width / imgA.displayWidth),
            syA * (frameA.height / imgA.displayHeight),
            width * (frameA.width / imgA.displayWidth),
            height * (frameA.height / imgA.displayHeight),
            0,
            0,
            width,
            height
        );

        const canvasB = document.createElement("canvas");
        canvasB.width = width;
        canvasB.height = height;
        const ctxB = canvasB.getContext("2d")!;
        const sxB = Math.max(boundsA.left - boundsB.left, 0);
        const syB = Math.max(boundsA.top - boundsB.top, 0);
        ctxB.drawImage(
            frameB,
            sxB * (frameB.width / imgB.displayWidth),
            syB * (frameB.height / imgB.displayHeight),
            width * (frameB.width / imgB.displayWidth),
            height * (frameB.height / imgB.displayHeight),
            0,
            0,
            width,
            height
        );

        // Get image data
        const dataA = ctxA.getImageData(0, 0, width, height).data;
        const dataB = ctxB.getImageData(0, 0, width, height).data;

        // Check for overlapping non-transparent pixels
        for (let i = 0; i < width * height; i++) {
            if (dataA[i * 4 + 3] > 0 && dataB[i * 4 + 3] > 0) {
                return true;
            }
        }
        return false;
    }

    private placeTarget() {
        const margin = 64;
        this.target.x = Phaser.Math.Between(margin, this.game.scale.width - margin);
        this.target.y = Phaser.Math.Between(margin, this.game.scale.height - margin);
    }

    private spawnEnemy() {
        const margin = 64;
        let x = Phaser.Math.Between(margin, this.game.scale.width - margin);
        let y = Phaser.Math.Between(margin, this.game.scale.height - margin);
        // Avoid spawning on player
        while (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < 100) {
            x = Phaser.Math.Between(margin, this.game.scale.width - margin);
            y = Phaser.Math.Between(margin, this.game.scale.height - margin);
        }
        this.enemies.addEnemyWithLocation(x, y).setDepth(30);
    }

    private handleTargetReached() {
        this.placeTarget();
        this.spawnEnemy();
        this.score++;
        this.alltime++;
        this.scoreText.setText(t('score', { n: this.score }));
        this.alltimeText.setText(t('alltime', { n: this.alltime }));
        localStorage.setItem(ALLTIME_KEY, String(this.alltime));
        if (this.score > this.highscore) {
            this.highscore = this.score;
            this.highscoreText.setText(t('highscore', { n: this.highscore }));
            localStorage.setItem(HIGHSCORE_KEY, String(this.highscore));
        }
    }

    private handlePlayerHit() {
        this.gameOver = true;
        this.physics.pause();

        // Important: Destroy the controller when the game is over
        if (this.playerController) {
            this.playerController.destroy();
        }

        // Disable drag input after game over
        this.input.off("pointerdown");
        this.input.off("pointerup");
        this.input.off("pointermove");

        // Show NEW GAME button in the center of the game using the Button class (like rescue)
        const centerX = this.game.scale.width / 2;
        const centerY = this.game.scale.height / 2 + 120;

        if (this.newGameButton) {
            this.newGameButton.destroy();
        }

        this.newGameButton = new Button(centerX, centerY, t('newGame'), this, () => {
            this.newGameButton.destroy();
            // Reset gameOver and resume physics before restart
            this.gameOver = false;
            this.scene.restart();
        });
        this.newGameButton.setOrigin(0.5, 0.5).setDepth(1000);
        this.scoreText.setDepth(1000)
        this.highscoreText.setDepth(1000);
        this.alltimeText.setDepth(1000);
    }
}
