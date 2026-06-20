import Phaser from 'phaser';
import { roomById } from '../data/rooms';
import { serviceDefinitions } from '../data/services';
import { SCENE_KEYS } from '../scene-keys';
import { audioSystem } from '../systems/audio';
import { calculateBaseScore } from '../systems/scoring';
import { gameSession } from '../systems/session';
import type { ServiceId } from '../types';
import { createPanel, createTextButton } from '../ui/button';

interface EncounterSceneData {
  roomId?: string;
}

export class EncounterScene extends Phaser.Scene {
  private roomId = '';

  private workingScoreText!: Phaser.GameObjects.Text;

  private requirementText!: Phaser.GameObjects.Text;

  private logText!: Phaser.GameObjects.Text;

  private serviceButtons: Phaser.GameObjects.Container[] = [];

  private safeButton!: Phaser.GameObjects.Container;

  private spontaneousButton!: Phaser.GameObjects.Container;

  constructor() {
    super(SCENE_KEYS.Encounter);
  }

  create(data: EncounterSceneData): void {
    this.roomId = data.roomId ?? '';

    const room = roomById.get(this.roomId);
    if (!room || room.type !== 'encounter') {
      this.scene.start(SCENE_KEYS.Overworld);
      return;
    }

    const encounter = gameSession.createEncounter(this.roomId);
    const run = gameSession.getSnapshot();
    if (!run) {
      this.scene.start(SCENE_KEYS.MainMenu);
      return;
    }

    audioSystem.configure(gameSession.isSoundEnabled());
    audioSystem.registerScene(this);

    this.cameras.main.setBackgroundColor('#151f31');
    createPanel(this, 36, 28, this.scale.width - 72, this.scale.height - 56);

    this.add
      .text(70, 62, `${room.name} Encounter`, {
        fontFamily: 'Trebuchet MS',
        fontSize: '40px',
        color: '#edf6ff',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(70, 108, `${encounter.visitor.displayName}, ${encounter.visitor.age} (21+ verified)`, {
        fontFamily: 'Trebuchet MS',
        fontSize: '24px',
        color: '#bbd6f1',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(70, 138, encounter.visitor.bio, {
        fontFamily: 'Trebuchet MS',
        fontSize: '18px',
        color: '#9ab9d8',
      })
      .setOrigin(0, 0.5);

    const factors = calculateBaseScore(encounter.visitor).modifiers
      .map((modifier) => `${modifier.label}: ${modifier.delta >= 0 ? '+' : ''}${modifier.delta} (${modifier.detail})`)
      .join('\n');

    this.add
      .text(70, 185, `Base factors:\n${factors}`, {
        fontFamily: 'Trebuchet MS',
        fontSize: '17px',
        lineSpacing: 5,
        color: '#d7e8ff',
      })
      .setOrigin(0);

    this.workingScoreText = this.add
      .text(740, 185, '', {
        fontFamily: 'Trebuchet MS',
        fontSize: '28px',
        color: '#f8f4bf',
      })
      .setOrigin(0);

    this.requirementText = this.add
      .text(740, 230, '', {
        fontFamily: 'Trebuchet MS',
        fontSize: '20px',
        color: '#9ed0ff',
      })
      .setOrigin(0);

    this.logText = this.add
      .text(740, 270, '', {
        fontFamily: 'Trebuchet MS',
        fontSize: '18px',
        color: '#bdd7f5',
        wordWrap: { width: 440 },
        lineSpacing: 6,
      })
      .setOrigin(0);

    this.add
      .text(70, 405, `Your points: ${run.points}`, {
        fontFamily: 'Trebuchet MS',
        fontSize: '21px',
        color: '#def2ff',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(70, 438, 'Use required services before choosing Safe or Spontaneous.', {
        fontFamily: 'Trebuchet MS',
        fontSize: '19px',
        color: '#c4daf2',
      })
      .setOrigin(0, 0.5);

    serviceDefinitions.forEach((service, index) => {
      const button = createTextButton(
        this,
        230 + index * 260,
        500,
        `${service.displayName}\nUse`,
        () => this.useService(service.id),
        { width: 228, height: 88, fontSize: '18px' },
      );

      this.serviceButtons.push(button);
    });

    this.safeButton = createTextButton(this, 360, 620, 'SAFE (-25%)', () => this.resolve('safe'), {
      width: 230,
      height: 64,
      fillColor: 0x446d97,
    });

    this.spontaneousButton = createTextButton(
      this,
      640,
      620,
      'SPONTANEOUS (RISK)',
      () => this.resolve('spontaneous'),
      { width: 280, height: 64, fillColor: 0x8f5e44 },
    );

    createTextButton(this, 980, 620, 'Back To Overworld', () => {
      audioSystem.playUiTap();
      this.scene.start(SCENE_KEYS.Overworld);
    }, { width: 240, height: 64, fillColor: 0x5a5f74 });

    this.refreshView('Encounter ready.');
  }

  private useService(serviceId: ServiceId): void {
    try {
      const snapshot = gameSession.applyServiceUse(serviceId);
      audioSystem.playServiceUse();
      this.refreshView(
        `${serviceId.replace('-', ' ')} used. Penalty applied. Required uses left: ${snapshot.requiredServiceUsesLeft}`,
      );
    } catch (error) {
      audioSystem.playDeny();
      this.refreshView(error instanceof Error ? error.message : 'Unable to use service.');
    }
  }

  private resolve(choice: 'safe' | 'spontaneous'): void {
    try {
      const result = gameSession.resolveActiveEncounter(choice);
      audioSystem.playEncounterResult(result.finalPoints);
      this.refreshView(
        `${choice.toUpperCase()} chosen. Result: ${result.finalPoints} points. Opening detailed report...`,
      );

      this.time.delayedCall(300, () => {
        this.scene.start(SCENE_KEYS.EncounterReport);
      });
    } catch (error) {
      audioSystem.playDeny();
      this.refreshView(error instanceof Error ? error.message : 'Unable to resolve encounter.');
    }
  }

  private refreshView(message: string): void {
    const run = gameSession.getSnapshot();
    const encounter = run?.activeEncounter;

    if (!run || !encounter) {
      this.scene.start(SCENE_KEYS.Overworld);
      return;
    }

    this.workingScoreText.setText(
      `Current value: ${encounter.workingScore}\nService penalty: -${encounter.servicePenalty}`,
    );

    this.requirementText.setText(`Services still required: ${encounter.requiredServiceUsesLeft}`);

    const inventory = Object.entries(run.inventory)
      .map(([id, count]) => `${id.split('-')[0]}:${count}`)
      .join('  ');

    this.logText.setText(`${message}\n\nInventory: ${inventory}\n\nChoice prompt: Safe?`);

    const canResolve = gameSession.canResolveEncounter();
    const alpha = canResolve ? 1 : 0.42;

    this.safeButton.setAlpha(alpha);
    this.spontaneousButton.setAlpha(alpha);

    if (canResolve) {
      this.safeButton.setInteractive({ useHandCursor: true });
      this.spontaneousButton.setInteractive({ useHandCursor: true });
    } else {
      this.safeButton.disableInteractive();
      this.spontaneousButton.disableInteractive();
    }

    for (const button of this.serviceButtons) {
      button.setAlpha(1);
    }
  }
}