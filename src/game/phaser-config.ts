import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { BootScene } from './scenes/boot-scene';
import { CheckoutReflexScene } from './scenes/checkout-reflex-scene';
import { EncounterReportScene } from './scenes/encounter-report-scene';
import { EncounterScene } from './scenes/encounter-scene';
import { MainMenuScene } from './scenes/main-menu-scene';
import { OverworldScene } from './scenes/overworld-scene';
import { RunSetupScene } from './scenes/run-setup-scene';
import { RunSummaryScene } from './scenes/run-summary-scene';
import { ShopScene } from './scenes/shop-scene';

export const phaserGameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#101826',
  pixelArt: true,
  render: {
    antialias: false,
    roundPixels: true,
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    min: {
      width: 800,
      height: 500,
    },
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [
    BootScene,
    MainMenuScene,
    RunSetupScene,
    OverworldScene,
    EncounterScene,
    ShopScene,
    EncounterReportScene,
    CheckoutReflexScene,
    RunSummaryScene,
  ],
};
