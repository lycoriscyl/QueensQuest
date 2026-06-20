import Phaser from 'phaser';
import { SCENE_KEYS } from '../scene-keys';
import { audioSystem } from '../systems/audio';
import { gameSession } from '../systems/session';
import { createPanel, createTextButton } from '../ui/button';

export class RunSummaryScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.RunSummary);
  }

  create(): void {
    const run = gameSession.getSnapshot();
    if (!run) {
      this.scene.start(SCENE_KEYS.MainMenu);
      return;
    }

    audioSystem.configure(gameSession.isSoundEnabled());
    audioSystem.registerScene(this);
    audioSystem.startMusicLoop('menu');

    this.cameras.main.setBackgroundColor('#141425');
    createPanel(this, 60, 40, this.scale.width - 120, this.scale.height - 80);

    this.add
      .text(this.scale.width / 2, 88, 'Run Summary', {
        fontFamily: 'Trebuchet MS',
        fontSize: '52px',
        color: '#f0efff',
      })
      .setOrigin(0.5);

    const checkout = run.checkoutResult;
    const lines = [
      `Total Score: ${run.points}`,
      `Connections: ${run.connections}`,
      `Special Experiences: ${run.specialExperiences}`,
      `Encounters Completed: ${run.encountersCompleted}`,
      checkout
        ? `Checkout Bonus: ${checkout.bonusPoints} x ${checkout.multiplier} (hits ${checkout.hits}, misses ${checkout.misses}, accuracy ${(checkout.accuracy * 100).toFixed(0)}%)`
        : 'Checkout Bonus: not completed',
      `Unlocks -> Premium Service Pack: ${run.unlockFlags.premiumServicePack ? 'Yes' : 'No'} | Insight Scanner: ${run.unlockFlags.insightScanner ? 'Yes' : 'No'}`,
    ];

    this.add
      .text(102, 170, lines.join('\n'), {
        fontFamily: 'Trebuchet MS',
        fontSize: '25px',
        color: '#dde6ff',
        lineSpacing: 12,
        wordWrap: { width: this.scale.width - 220 },
      })
      .setOrigin(0);

    createTextButton(this, this.scale.width / 2 - 170, this.scale.height - 112, 'Main Menu', () => {
      audioSystem.playUiTap();
      gameSession.endRun();
      this.scene.start(SCENE_KEYS.MainMenu);
    }, { width: 220, height: 62 });

    createTextButton(this, this.scale.width / 2 + 170, this.scale.height - 112, 'Play Again', () => {
      audioSystem.playUiTap();
      gameSession.endRun();
      this.scene.start(SCENE_KEYS.RunSetup, { mode: 'new' });
    }, { width: 220, height: 62, fillColor: 0x406a9e });
  }
}