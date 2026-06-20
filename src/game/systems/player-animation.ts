import type Phaser from 'phaser';
import { PLAYER_TRIMMED_TEXTURE_KEY } from '../config';

export type PlayerFacing = 'down' | 'up' | 'right' | 'left';

const ANIMATION_FACING: Exclude<PlayerFacing, 'left'>[] = ['down', 'up', 'right'];

const FRAME_VARIANTS = [
  { dx: 0, dy: 0, scaleX: 1, scaleY: 1 },
  { dx: 4, dy: 5, scaleX: 0.94, scaleY: 0.97 },
  { dx: -4, dy: 5, scaleX: 0.94, scaleY: 0.97 },
] as const;

const DIRECTION_STYLE: Record<Exclude<PlayerFacing, 'left'>, { tint: string; offsetX: number; offsetY: number; squeezeX: number; squeezeY: number }> = {
  down: { tint: 'rgba(0,0,0,0)', offsetX: 0, offsetY: 0, squeezeX: 1, squeezeY: 1 },
  up: { tint: 'rgba(12,24,46,0.28)', offsetX: 0, offsetY: -8, squeezeX: 0.98, squeezeY: 0.98 },
  right: { tint: 'rgba(24,12,5,0.10)', offsetX: 12, offsetY: 0, squeezeX: 0.84, squeezeY: 1 },
};

function textureKey(direction: Exclude<PlayerFacing, 'left'>, frameIndex: number): string {
  return `player-${direction}-${frameIndex}`;
}

export function bootstrapPlayerDirectionalAnimations(scene: Phaser.Scene): void {
  if (!scene.textures.exists(PLAYER_TRIMMED_TEXTURE_KEY)) {
    return;
  }

  ANIMATION_FACING.forEach((direction) => {
    for (let frameIndex = 0; frameIndex < FRAME_VARIANTS.length; frameIndex += 1) {
      const key = textureKey(direction, frameIndex);
      if (scene.textures.exists(key)) {
        continue;
      }

      createDirectionalFrame(scene, direction, frameIndex, key);
    }
  });

  createAnimationIfMissing(scene, 'player-idle-down', [textureKey('down', 0), textureKey('down', 1)], 2);
  createAnimationIfMissing(
    scene,
    'player-walk-down',
    [textureKey('down', 0), textureKey('down', 1), textureKey('down', 0), textureKey('down', 2)],
    8,
  );

  createAnimationIfMissing(scene, 'player-idle-up', [textureKey('up', 0), textureKey('up', 1)], 2);
  createAnimationIfMissing(
    scene,
    'player-walk-up',
    [textureKey('up', 0), textureKey('up', 1), textureKey('up', 0), textureKey('up', 2)],
    8,
  );

  createAnimationIfMissing(scene, 'player-idle-right', [textureKey('right', 0), textureKey('right', 1)], 2);
  createAnimationIfMissing(
    scene,
    'player-walk-right',
    [textureKey('right', 0), textureKey('right', 1), textureKey('right', 0), textureKey('right', 2)],
    8,
  );
}

export function animationKeyForState(isMoving: boolean, facing: PlayerFacing): string {
  const verb = isMoving ? 'walk' : 'idle';
  const direction = facing === 'left' ? 'right' : facing;
  return `player-${verb}-${direction}`;
}

function createDirectionalFrame(
  scene: Phaser.Scene,
  direction: Exclude<PlayerFacing, 'left'>,
  frameIndex: number,
  key: string,
): void {
  const sourceTexture = scene.textures.get(PLAYER_TRIMMED_TEXTURE_KEY);
  const sourceImage = sourceTexture.getSourceImage() as CanvasImageSource;

  const width = sourceTexture.getSourceImage().width as number;
  const height = sourceTexture.getSourceImage().height as number;
  const variant = FRAME_VARIANTS[frameIndex];
  const style = DIRECTION_STYLE[direction];

  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) {
    return;
  }

  const context = texture.getContext();
  context.imageSmoothingEnabled = false;
  context.clearRect(0, 0, width, height);

  const frameWidth = Math.round(width * variant.scaleX * style.squeezeX);
  const frameHeight = Math.round(height * variant.scaleY * style.squeezeY);
  const offsetX = Math.round((width - frameWidth) / 2 + variant.dx + style.offsetX);
  const offsetY = Math.round((height - frameHeight) / 2 + variant.dy + style.offsetY);

  context.drawImage(sourceImage, 0, 0, width, height, offsetX, offsetY, frameWidth, frameHeight);

  if (style.tint !== 'rgba(0,0,0,0)') {
    context.fillStyle = style.tint;
    context.fillRect(0, 0, width, height);
  }

  if (direction === 'up') {
    context.fillStyle = 'rgba(11,18,35,0.35)';
    context.fillRect(Math.round(width * 0.22), Math.round(height * 0.55), Math.round(width * 0.56), Math.round(height * 0.16));
  }

  texture.refresh();
}

function createAnimationIfMissing(
  scene: Phaser.Scene,
  key: string,
  frameTextureKeys: string[],
  frameRate: number,
): void {
  if (scene.anims.exists(key)) {
    return;
  }

  scene.anims.create({
    key,
    frames: frameTextureKeys.map((frameKey) => ({ key: frameKey })),
    frameRate,
    repeat: -1,
  });
}