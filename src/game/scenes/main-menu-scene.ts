import Phaser from 'phaser';
import { SCENE_KEYS } from '../scene-keys';
import { audioSystem } from '../systems/audio';
import { gameSession } from '../systems/session';
import { createPanel, createTextButton } from '../ui/button';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.MainMenu);
  }

  create(): void {
    const width = this.scale.width;
    const height = this.scale.height;

    audioSystem.configure(gameSession.isSoundEnabled());
    audioSystem.registerScene(this);
    audioSystem.startMusicLoop('menu');

    this.cameras.main.setBackgroundColor('#0f1728');

    createPanel(this, width * 0.16, height * 0.14, width * 0.68, height * 0.72);

    this.add
      .text(width * 0.5, 94, 'Spa Score Quest', {
        fontFamily: 'Trebuchet MS',
        fontSize: '58px',
        color: '#ebf5ff',
      })
      .setOrigin(0.5);

    this.add
      .text(width * 0.5, 162, 'Adult-only, non-explicit strategy run. All guests are 21+.', {
        fontFamily: 'Trebuchet MS',
        fontSize: '20px',
        color: '#b8cde8',
      })
      .setOrigin(0.5);

    createTextButton(this, width * 0.5, height * 0.45, 'Start New Run', () => {
      audioSystem.playUiTap();
      this.scene.start(SCENE_KEYS.RunSetup, { mode: 'new' });
    });

    if (gameSession.hasSnapshot()) {
      createTextButton(this, width * 0.5, height * 0.55, 'Resume Last Run', () => {
        audioSystem.playUiTap();
        this.scene.start(SCENE_KEYS.RunSetup, { mode: 'resume' });
      });
    }

    const soundEnabled = gameSession.isSoundEnabled();
    createTextButton(this, width * 0.5, height * 0.65, `Sound: ${soundEnabled ? 'On' : 'Off'}`, () => {
      const nextValue = !gameSession.isSoundEnabled();
      gameSession.setSoundEnabled(nextValue);
      audioSystem.configure(nextValue);
      if (nextValue) {
        audioSystem.playUiTap();
        audioSystem.startMusicLoop('menu');
      } else {
        audioSystem.stopMusicLoop();
      }
      this.scene.restart();
    }, { width: 260, height: 52, fontSize: '20px', fillColor: 0x3a527a });

    const unlocks = gameSession.getUnlockFlags();

    this.add
      .text(
        width * 0.5,
        height * 0.76,
        `Unlocks | Premium Service Pack: ${unlocks.premiumServicePack ? 'Yes' : 'No'}  •  Insight Scanner: ${unlocks.insightScanner ? 'Yes' : 'No'}`,
        {
          fontFamily: 'Trebuchet MS',
          fontSize: '18px',
          color: '#8eb4de',
        },
      )
      .setOrigin(0.5);
  }
}