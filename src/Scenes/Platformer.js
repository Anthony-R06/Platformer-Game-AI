class Platformer extends Phaser.Scene {
    constructor() {
        super("platformerScene");
        this.score = 0;
        this.secretFound = false;
        this.won = false;
        this.airControlSpeed = 75;
    }

    preload() {
        this.load.tilemapTiledJSON("platformer-level-1", "assets/platformer-level-1.tmj");
        this.load.image("tilemap_tiles", "assets/tilemap_packed.png");
        this.load.spritesheet("tilemap_sheet", "assets/tilemap_packed.png", {
            frameWidth: 18,
            frameHeight: 18
        });
        this.load.multiatlas("platformer_characters", "assets/tilemap-characters-packed.json", "assets/");
        this.load.multiatlas("kenny-particles", "assets/kenny-particles.json", "assets/");
        this.load.audio("jumpSound", "assets/Mario Jump.mp3");
        this.load.audio("coinSound", "assets/Mario Coin.mp3");
        this.load.audio("buttonSound", "assets/ButtonSound.mp3");
        this.load.audio("victorySound", "assets/WIN sound effect no copyright (1).mp3");
    }

    create() {
        this.createMap();
        this.createPlayer();
        this.createCoins();
        this.createCamera();
        this.createParticles();
        this.createUI();
        this.createSounds();
        this.setupCollisions();
    }

    createMap() {
        this.map = this.add.tilemap("platformer-level-1", 18, 18, 40, 60);
        this.tileset = this.map.addTilesetImage("kenny_tilemap_packed", "tilemap_tiles");

        this.backgroundLayer = this.map.createLayer("Backround", this.tileset, 0, 0);
        this.backgroundDetailLayer = this.map.createLayer("Backround Detail", this.tileset, 0, 0);
        this.cloudsLayer = this.map.createLayer("Clouds", this.tileset, 0, 0);
        this.secretLayer = this.map.createLayer("Secret", this.tileset, 0, 0);
        this.groundLayer = this.map.createLayer("Ground-n-Platforms", this.tileset, 0, 0);
        this.foregroundLayer = this.map.createLayer("Forground", this.tileset, 0, 0);

        this.backgroundLayer.setAlpha(0.66);
        this.backgroundLayer.setTint(0xa9a9a9);

        this.groundLayer.setCollisionByProperty({ collides: true });

        this.secretLayer.setVisible(false);
        this.secretLayer.setCollisionByProperty({ collides: true });

        this.physics.world.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
    }

    createPlayer() {
        this.player = this.physics.add.sprite(27, 2050, "platformer_characters", "tile_0000.png");
        this.player.setScale(1.40);
        this.player.setCollideWorldBounds(true);

        this.anims.create({
            key: "walk",
            frames: [
                { key: "platformer_characters", frame: "tile_0000.png" },
                { key: "platformer_characters", frame: "tile_0001.png" }
            ],
            frameRate: 15,
            repeat: -1
        });

        this.anims.create({
            key: "idle",
            frames: [{ key: "platformer_characters", frame: "tile_0000.png" }],
            frameRate: 1,
            repeat: -1
        });

        this.anims.create({
            key: "jump",
            frames: [{ key: "platformer_characters", frame: "tile_0001.png" }],
            frameRate: 1,
            repeat: 0
        });
    }

    createCoins() {
        this.coins = this.physics.add.group();

        const objectLayer = this.map.getObjectLayer("Objects");
        if (objectLayer) {
            for (const obj of objectLayer.objects) {
                if (obj.name === "coin") {
                    let cx = obj.x * 2;
                    let cy = obj.y * 2;
                    let coin = this.coins.create(cx, cy, "tilemap_sheet", 151);
                    coin.setScale(2.0);
                    coin.setOrigin(0, 1);
                    coin.body.setAllowGravity(false);
                    coin.body.setImmovable(true);
                }
            }
        }
    }

    createCamera() {
        this.cameras.main.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
        this.cameras.main.setScroll(0, 1440);
        this.cameras.main.setBackgroundColor("#000000");
    }

    createParticles() {
        this.walkEmitter = this.add.particles(0, 0, "kenny-particles", {
            frame: ["smoke_03.png", "smoke_09.png"],
            scale: { start: 0.05, end: 0 },
            lifespan: 700,
            gravityY: -100,
            alpha: { start: 1.0, end: 0.1 },
            frequency: 80,
            quantity: 1,
            speedX: 50,
            emitting: false
        });
        this.walkEmitter.startFollow(this.player, 0, this.player.displayHeight / 2 - 8);

        this.coinEmitter = this.add.particles(0, 0, "kenny-particles", {
            frame: "star_07.png",
            scale: { start: 0.05, end: 0 },
            lifespan: 300,
            speed: { min: 50, max: 100 },
            blendMode: "ADD",
            quantity: 5,
            emitting: false
        });
    }

    createUI() {
        this.scoreText = this.add.text(1260, 1460, "Score: 0", {
            fontFamily: "Arial",
            fontSize: "32px",
            color: "#ffffff"
        });

        this.winText = this.add.text(110, 60, "You Reached the Top!       Restarting...     ", {
            fontFamily: "Arial",
            fontSize: "60px",
            color: "#000000"
        });
        this.winText.setVisible(false);
    }

    createSounds() {
        this.jumpSound = this.sound.add("jumpSound", { volume: 0.4 });
        this.coinSound = this.sound.add("coinSound", { volume: 0.4 });
        this.buttonSound = this.sound.add("buttonSound", { volume: 0.4 });
        this.victorySound = this.sound.add("victorySound", { volume: 2.0 });
    }

    setupCollisions() {
        this.physics.add.collider(this.player, this.groundLayer);
        this.physics.add.overlap(this.player, this.coins, this.collectCoin, null, this);
    }

    collectCoin(player, coin) {
        this.coinEmitter.explode(5, coin.x, coin.y);
        coin.destroy();
        this.score += 10;
        this.scoreText.setText("Score: " + this.score);
        this.coinSound.play();
    }

    update() {
        this.handleMovement();
        this.updateCamera();
        this.checkSecret();
        this.checkWin();
    }

    handleMovement() {
        let cursors = this.input.keyboard.createCursorKeys();
        let onGround = this.player.body.blocked.down;

        if (onGround) {
            if (cursors.left.isDown) {
                this.player.setVelocityX(-200);
                this.player.resetFlip();
            } else if (cursors.right.isDown) {
                this.player.setVelocityX(200);
                this.player.setFlip(true, false);
            } else {
                this.player.setVelocityX(0);
            }

            if (Phaser.Input.Keyboard.JustDown(cursors.up) || Phaser.Input.Keyboard.JustDown(cursors.space)) {
                this.player.setVelocityY(-600);
                this.jumpSound.play();
            }

            if (cursors.left.isDown || cursors.right.isDown) {
                this.player.anims.play("walk", true);
            } else {
                this.player.anims.play("idle", true);
            }

            this.updateWalkParticles(cursors);
        } else {
            let additive = this.airControlSpeed * 0.05;
            if (cursors.left.isDown) {
                this.player.setVelocityX(this.player.body.velocity.x - additive);
                this.player.resetFlip();
            } else if (cursors.right.isDown) {
                this.player.setVelocityX(this.player.body.velocity.x + additive);
                this.player.setFlip(true, false);
            }

            this.player.body.setVelocityX(
                Phaser.Math.Clamp(this.player.body.velocity.x, -200, 200)
            );

            this.player.anims.play("jump", true);
            this.walkEmitter.emitting = false;
        }
    }

    updateWalkParticles(cursors) {
        if (cursors.left.isDown || cursors.right.isDown) {
            this.walkEmitter.emitting = true;
            let facingRight = this.player.flipX;
            this.walkEmitter.followOffset.x = facingRight ? -this.player.displayWidth / 2 : this.player.displayWidth / 2;
            this.walkEmitter.followOffset.y = this.player.displayHeight / 2 - 8;
            this.walkEmitter.speedX = facingRight ? 50 : -50;
        } else {
            this.walkEmitter.emitting = false;
        }
    }

    updateCamera() {
        let playerY = this.player.y;
        let cam = this.cameras.main;

        if (playerY >= 1440) {
            cam.setScroll(0, 1440);
            cam.setBackgroundColor("#1a1b29");
            this.scoreText.setY(1460);
        } else if (playerY >= 720) {
            cam.setScroll(0, 720);
            cam.setBackgroundColor("#283371");
            this.scoreText.setY(740);
        } else {
            cam.setScroll(0, 0);
            cam.setBackgroundColor("#5174ff");
            this.scoreText.setY(20);
        }
    }

    checkSecret() {
        if (this.secretFound) return;
        if (this.player.y >= 2100 && this.player.x >= 1380) {
            this.secretFound = true;
            this.secretLayer.setVisible(true);
            this.physics.add.collider(this.player, this.secretLayer);
            this.buttonSound.play();
        }
    }

    checkWin() {
        if (this.won) return;
        if (this.player.x <= 140 && this.player.y <= 130) {
            this.won = true;
            this.winText.setVisible(true);
            this.victorySound.play();
            this.time.delayedCall(3000, () => {
                this.score = 0;
                this.secretFound = false;
                this.won = false;
                this.scene.restart();
            });
        }
    }
}
