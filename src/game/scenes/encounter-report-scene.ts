import Phaser from 'phaser';
import { gameConfig } from '../config';
import { SCENE_KEYS } from '../scene-keys';
import { audioSystem } from '../systems/audio';
import { gameSession } from '../systems/session';
import { createPanel, createTextButton } from '../ui/button';

export class EncounterReportScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.EncounterReport);
  }

  create(): void {
    const result = gameSession.getLatestEncounterResult();
    const run = gameSession.getSnapshot();

    if (!result || !run) {
      this.scene.start(SCENE_KEYS.Overworld);
      return;
    }

    audioSystem.configure(gameSession.isSoundEnabled());
    audioSystem.registerScene(this);

    this.cameras.main.setBackgroundColor('#122337');
    createPanel(this, 48, 36, this.scale.width - 96, this.scale.height - 72);

    this.add
      .text(84, 78, `${result.visitorName} Report`, {
        fontFamily: 'Trebuchet MS',
        fontSize: '44px',
        color: '#edf7ff',
      })
      .setOrigin(0, 0.5);

    const lines = [
      `Base Score: ${result.baseScore}`,
      `Score before choice: ${result.preChoiceScore}`,
      ...result.modifiers.map(
        (modifier) => `${modifier.label}: ${modifier.delta >= 0 ? '+' : ''}${modifier.delta} (${modifier.detail})`,
      ),
      `Final points earned: +${result.finalPoints}`,
    ];

    this.add
      .text(84, 136, lines.join('\n'), {
        fontFamily: 'Trebuchet MS',
        fontSize: '20px',
        color: '#d0e5fb',
        lineSpacing: 7,
        wordWrap: { width: this.scale.width - 180 },
      })
      .setOrigin(0);

    const checkoutHint = run.checkoutUnlocked
      ? 'Checkout unlocked. Visit the checkout desk to trigger bonus round.'
      : `Checkout progress: ${run.connections}/${gameConfig.maxEncountersBeforeCheckout} connections complete.`;

    this.add
      .text(84, this.scale.height - 150, checkoutHint, {
        fontFamily: 'Trebuchet MS',
        fontSize: '22px',
        color: '#9fd2ff',
      })
      .setOrigin(0, 0.5);

    createTextButton(this, this.scale.width - 200, this.scale.height - 84, 'Continue', () => {
      audioSystem.playUiTap();
      this.scene.start(SCENE_KEYS.Overworld);
    }, { width: 190, height: 56 });
  }
}