import Phaser from 'phaser';
import { SCENE_KEYS } from '../scene-keys';
import { audioSystem } from '../systems/audio';
import { gameSession } from '../systems/session';
import { createPanel } from '../ui/button';

export class CheckoutReflexScene extends Phaser.Scene {
  private hits = 0;

  private misses = 0;

  private rawBonus = 0;

  private timeLeft = 15;

  private hudText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.CheckoutReflex);
  }

  create(): void {
    const run = gameSession.getSnapshot();
    if (!run?.checkoutUnlocked) {
      this.scene.start(SCENE_KEYS.Overworld);
      return;
    }

    audioSystem.configure(gameSession.isSoundEnabled());
    audioSystem.registerScene(this);
    audioSystem.startMusicLoop('bonus');

    this.cameras.main.setBackgroundColor('#1a1430');
    createPanel(this, 36, 24, this.scale.width - 72, this.scale.height - 48);

    this.add
      .text(this.scale.width * 0.5, 58, 'Checkout Bonus: Room Call Reflex', {
        fontFamily: 'Trebuchet MS',
        fontSize: '40px',
        color: '#f0e8ff',
      })
      .setOrigin(0.5);

    this.add
      .text(this.scale.width * 0.5, 102, 'Tap or click incoming room calls before they drop.', {
        fontFamily: 'Trebuchet MS',
        fontSize: '20px',
        color: '#d4c3ff',
      })
      .setOrigin(0.5);

    this.hudText = this.add
      .text(52, 120, '', {
        fontFamily: 'Trebuchet MS',
        fontSize: '20px',
        color: '#ece7ff',
      })
      .setOrigin(0);

    this.updateHud();

    this.time.addEvent({
      delay: 730,
      loop: true,
      callback: () => this.spawnTarget(),
    });

    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        this.timeLeft -= 1;
        this.updateHud();

        if (this.timeLeft <= 0) {
          this.finishRound();
        }
      },
    });
  }

  private spawnTarget(): void {
    if (this.timeLeft <= 0) {
      return;
    }

    const x = Phaser.Math.Between(80, this.scale.width - 80);
    const value = Phaser.Math.Between(6, 14);

    const target = this.add
      .circle(x, 158, 26, 0xba8cff, 0.92)
      .setStrokeStyle(2, 0xefe1ff, 0.9)
      .setInteractive({ useHandCursor: true });

    const label = this.add
      .text(x, 158, `${value}`, {
        fontFamily: 'Trebuchet MS',
        fontSize: '20px',
        color: '#1f1435',
      })
      .setOrigin(0.5);

    const dropTween = this.tweens.add({
      targets: [target, label],
      y: this.scale.height - 96,
      duration: Phaser.Math.Between(1400, 2200),
      ease: 'Linear',
      onComplete: () => {
        if (target.active) {
          this.misses += 1;
          audioSystem.playMinigameMiss();
          target.destroy();
          label.destroy();
          this.updateHud();
        }
      },
    });

    target.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (!target.active) {
        return;
      }

      this.hits += 1;
      this.rawBonus += value;
      audioSystem.playMinigameHit();
      dropTween.stop();
      target.destroy();
      label.destroy();
      this.updateHud();
    });
  }

  private updateHud(): void {
    this.hudText.setText(`Time: ${this.timeLeft}s  |  Hits: ${this.hits}  |  Misses: ${this.misses}  |  Raw Bonus: ${this.rawBonus}`);
  }

  private finishRound(): void {
    const attempts = this.hits + this.misses;
    const accuracy = attempts > 0 ? this.hits / attempts : 0;
    const multiplier = Number((1 + accuracy * 0.5).toFixed(2));
    const bonusPoints = Math.round(this.rawBonus + this.hits * 7 + Math.max(0, (accuracy - 0.5) * 120));

    gameSession.completeCheckout({
      hits: this.hits,
      misses: this.misses,
      accuracy,
      bonusPoints,
      multiplier,
    });
    audioSystem.playEncounterResult(bonusPoints);

    this.time.delayedCall(220, () => {
      this.scene.start(SCENE_KEYS.RunSummary);
    });
  }
}