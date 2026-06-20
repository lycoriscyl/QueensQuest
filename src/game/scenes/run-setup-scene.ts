import Phaser from 'phaser';
import { SCENE_KEYS } from '../scene-keys';
import { audioSystem } from '../systems/audio';
import { gameSession } from '../systems/session';
import { createPanel, createTextButton } from '../ui/button';

interface RunSetupData {
  mode?: 'new' | 'resume';
}

export class RunSetupScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.RunSetup);
  }

  create(data: RunSetupData): void {
    const width = this.scale.width;
    const height = this.scale.height;

    audioSystem.configure(gameSession.isSoundEnabled());
    audioSystem.registerScene(this);

    this.cameras.main.setBackgroundColor('#141f33');
    createPanel(this, width * 0.13, height * 0.14, width * 0.74, height * 0.72);

    this.add
      .text(width * 0.5, 120, 'Run Setup', {
        fontFamily: 'Trebuchet MS',
        fontSize: '48px',
        color: '#e9f4ff',
      })
      .setOrigin(0.5);

    this.add
      .text(
        width * 0.5,
        220,
        'Goal: maximize score before checkout. Safe is stable with -25%.\nSpontaneous is risk/reward based on hidden guest traits.',
        {
          fontFamily: 'Trebuchet MS',
          fontSize: '22px',
          align: 'center',
          color: '#bdd4ef',
          lineSpacing: 8,
        },
      )
      .setOrigin(0.5);

    createTextButton(this, width * 0.5, height * 0.57, data.mode === 'resume' ? 'Continue Run' : 'Begin Run', () => {
      audioSystem.playUiTap();
      if (data.mode === 'resume') {
        const snapshot = gameSession.getSnapshot();
        if (snapshot) {
          gameSession.hydrateFromSnapshot(snapshot);
        } else {
          gameSession.startNewRun();
        }
      } else {
        gameSession.startNewRun();
      }

      this.scene.start(SCENE_KEYS.Overworld);
    });

    createTextButton(this, width * 0.5, height * 0.68, 'Back', () => {
      audioSystem.playUiTap();
      this.scene.start(SCENE_KEYS.MainMenu);
    }, { width: 160, height: 46, fontSize: '18px' });
  }
}