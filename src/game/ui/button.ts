import Phaser from 'phaser';

export interface ButtonOptions {
  readonly width?: number;
  readonly height?: number;
  readonly fontSize?: string;
  readonly fillColor?: number;
  readonly hoverColor?: number;
  readonly textColor?: string;
}

export function createTextButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  options: ButtonOptions = {},
): Phaser.GameObjects.Container {
  const width = options.width ?? 240;
  const height = options.height ?? 56;
  const fillColor = options.fillColor ?? 0x294368;
  const hoverColor = options.hoverColor ?? 0x3a5f8f;

  const bg = scene.add
    .rectangle(0, 0, width, height, fillColor, 0.95)
    .setStrokeStyle(2, 0x9ec7ff, 0.9)
    .setOrigin(0.5, 0.5);

  const text = scene.add
    .text(0, 0, label, {
      fontFamily: 'Trebuchet MS',
      fontSize: options.fontSize ?? '20px',
      color: options.textColor ?? '#eef5ff',
    })
    .setOrigin(0.5, 0.5);

  const button = scene.add.container(x, y, [bg, text]);
  button.setSize(width, height);
  button.setInteractive({ useHandCursor: true });

  button
    .on('pointerover', () => {
      bg.setFillStyle(hoverColor, 1);
    })
    .on('pointerout', () => {
      bg.setFillStyle(fillColor, 0.95);
    })
    .on('pointerdown', () => {
      bg.setFillStyle(0x476f9f, 1);
    })
    .on('pointerup', () => {
      bg.setFillStyle(fillColor, 0.95);
      onClick();
    });

  return button;
}

export function createPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  alpha = 0.75,
): Phaser.GameObjects.Rectangle {
  return scene.add
    .rectangle(x, y, width, height, 0x0d1626, alpha)
    .setStrokeStyle(2, 0x5f88bf, 0.75)
    .setOrigin(0, 0);
}