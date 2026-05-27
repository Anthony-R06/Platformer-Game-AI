const config = {
    type: Phaser.AUTO,
    width: 1440,
    height: 720,
    parent: "phaser-game",
    pixelArt: true,
    physics: {
        default: "arcade",
        arcade: {
            gravity: { y: 1500 },
            tileBias: 24,
            debug: false
        }
    },
    scene: [Platformer]
};

const game = new Phaser.Game(config);
