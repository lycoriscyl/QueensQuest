import Phaser from 'phaser';
import { PLAYER_SOURCE_PATH, PLAYER_TEXTURE_KEY, PLAYER_TRIM_BOUNDS, PLAYER_TRIMMED_TEXTURE_KEY } from '../config';
import { SCENE_KEYS } from '../scene-keys';
import { bootstrapPlayerDirectionalAnimations } from '../systems/player-animation';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.Boot);
  }

  preload(): void {
    this.add.text(this.scale.width / 2, this.scale.height / 2, 'Loading Spa Score Quest...', {
      fontFamily: 'Trebuchet MS',
      fontSize: '28px',
      color: '#f4f9ff',
    }).setOrigin(0.5);

    this.load.image(PLAYER_TEXTURE_KEY, PLAYER_SOURCE_PATH);
  }

  create(): void {
    const sourceTexture = this.textures.get(PLAYER_TEXTURE_KEY);
    const sourceImage = sourceTexture.getSourceImage() as CanvasImageSource | null;

    if (sourceImage) {
      const trimmed = this.textures.createCanvas(
        PLAYER_TRIMMED_TEXTURE_KEY,
        PLAYER_TRIM_BOUNDS.width,
        PLAYER_TRIM_BOUNDS.height,
      );

      if (trimmed) {
        const context = trimmed.getContext();
        context.imageSmoothingEnabled = false;
        context.drawImage(
          sourceImage,
          PLAYER_TRIM_BOUNDS.x,
          PLAYER_TRIM_BOUNDS.y,
          PLAYER_TRIM_BOUNDS.width,
          PLAYER_TRIM_BOUNDS.height,
          0,
          0,
          PLAYER_TRIM_BOUNDS.width,
          PLAYER_TRIM_BOUNDS.height,
        );
        trimmed.refresh();
      }
    }

    bootstrapPlayerDirectionalAnimations(this);

    this.scene.start(SCENE_KEYS.MainMenu);
  }
}
