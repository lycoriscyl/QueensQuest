import Phaser from 'phaser';
import { gameConfig, PLAYER_TEXTURE_KEY, PLAYER_TRIMMED_TEXTURE_KEY } from '../config';
import { roomById, roomNodes } from '../data/rooms';
import { VirtualControls } from '../input/virtual-controls';
import { SCENE_KEYS } from '../scene-keys';
import { audioSystem } from '../systems/audio';
import { animationKeyForState, type PlayerFacing } from '../systems/player-animation';
import { gameSession } from '../systems/session';
import type { RoomNode } from '../types';

interface MovementKeys {
  W: Phaser.Input.Keyboard.Key;
  A: Phaser.Input.Keyboard.Key;
  S: Phaser.Input.Keyboard.Key;
  D: Phaser.Input.Keyboard.Key;
  UP: Phaser.Input.Keyboard.Key;
  DOWN: Phaser.Input.Keyboard.Key;
  LEFT: Phaser.Input.Keyboard.Key;
  RIGHT: Phaser.Input.Keyboard.Key;
  SPACE: Phaser.Input.Keyboard.Key;
  E: Phaser.Input.Keyboard.Key;
}

function roomColor(type: RoomNode['type']): number {
  switch (type) {
    case 'encounter':
      return 0x4f8fcd;
    case 'shop':
      return 0x5dc493;
    case 'checkout':
      return 0xe6a353;
    case 'lounge':
      return 0x8090aa;
    default:
      return 0x4f8fcd;
  }
}

export class OverworldScene extends Phaser.Scene {
  private movementKeys!: MovementKeys;

  private player!: Phaser.Physics.Arcade.Sprite;

  private virtualControls!: VirtualControls;

  private readonly roomVisuals = new Map<string, Phaser.GameObjects.Arc>();

  private hudText!: Phaser.GameObjects.Text;

  private promptText!: Phaser.GameObjects.Text;

  private statusText!: Phaser.GameObjects.Text;

  private moving = false;

  private facing: PlayerFacing = 'down';

  constructor() {
    super(SCENE_KEYS.Overworld);
  }

  create(): void {
    if (!gameSession.hasSnapshot()) {
      gameSession.startNewRun();
    }

    audioSystem.configure(gameSession.isSoundEnabled());
    audioSystem.registerScene(this);
    audioSystem.startMusicLoop('run');

    this.cameras.main.setBackgroundColor('#101a2b');
    this.physics.world.setBounds(0, 0, 1280, 720);

    this.drawMap();
    this.createPlayer();

    const keys = this.input.keyboard?.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,E');
    if (!keys) {
      throw new Error('Unable to initialize keyboard controls.');
    }
    this.movementKeys = keys as MovementKeys;

    this.virtualControls = new VirtualControls(this);
    this.virtualControls.setVisible(this.sys.game.device.input.touch);

    this.createHud();
    this.refreshHud();

    this.time.addEvent({
      delay: 250,
      loop: true,
      callback: () => this.refreshHud(),
    });
  }

  update(): void {
    this.handleMovement();
    this.updatePrompt();
    this.handleActions();
  }

  private createPlayer(): void {
    const entry = roomById.get('entry');
    if (!entry) {
      throw new Error('Missing entry room node.');
    }

    this.player = this.physics.add.sprite(entry.x, entry.y, PLAYER_TEXTURE_KEY);
    if (this.textures.exists('player-down-0')) {
      this.player.setTexture('player-down-0');
    } else if (this.textures.exists(PLAYER_TRIMMED_TEXTURE_KEY)) {
      this.player.setTexture(PLAYER_TRIMMED_TEXTURE_KEY);
    }
    this.player.setScale(0.14);
    this.player.setCollideWorldBounds(true);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(180, 228, true);
    body.setOffset(56, 250);

    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);
    this.cameras.main.setLerp(0.16, 0.16);

    this.playCharacterAnimation(false);
  }

  private drawMap(): void {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x11213a, 0x11213a, 0x0e1626, 0x0e1626, 1);
    graphics.fillRect(0, 0, 1280, 720);

    graphics.lineStyle(4, 0x2f4f73, 0.6);

    const drawnPairs = new Set<string>();
    for (const node of roomNodes) {
      for (const linkedId of node.links) {
        const linked = roomById.get(linkedId);
        if (!linked) {
          continue;
        }

        const pair = [node.id, linkedId].sort().join('-');
        if (drawnPairs.has(pair)) {
          continue;
        }

        drawnPairs.add(pair);
        graphics.strokeLineShape(new Phaser.Geom.Line(node.x, node.y, linked.x, linked.y));
      }
    }

    for (const node of roomNodes) {
      const arc = this.add
        .circle(node.x, node.y, node.type === 'checkout' ? 28 : 22, roomColor(node.type), 0.95)
        .setStrokeStyle(2, 0xd6e9ff, 0.6);

      this.add
        .text(node.x, node.y - 36, node.name, {
          fontFamily: 'Trebuchet MS',
          fontSize: '14px',
          color: '#dceeff',
        })
        .setOrigin(0.5)
        .setAlpha(0.92);

      this.roomVisuals.set(node.id, arc);
    }
  }

  private createHud(): void {
    const background = this.add
      .rectangle(18, 16, 550, 108, 0x071122, 0.74)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0x557dab, 0.8)
      .setScrollFactor(0)
      .setDepth(30);

    this.hudText = this.add
      .text(32, 30, '', {
        fontFamily: 'Trebuchet MS',
        fontSize: '18px',
        lineSpacing: 6,
        color: '#e7f2ff',
      })
      .setScrollFactor(0)
      .setDepth(31);

    this.promptText = this.add
      .text(this.scale.width / 2, this.scale.height - 28, '', {
        fontFamily: 'Trebuchet MS',
        fontSize: '20px',
        color: '#f6fbff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(31);

    this.statusText = this.add
      .text(this.scale.width / 2, this.scale.height - 64, '', {
        fontFamily: 'Trebuchet MS',
        fontSize: '18px',
        color: '#9fd0ff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(31);

    background.setDepth(30);

    this.scale.on(Phaser.Scale.Events.RESIZE, () => {
      this.promptText.setPosition(this.scale.width / 2, this.scale.height - 28);
      this.statusText.setPosition(this.scale.width / 2, this.scale.height - 64);
    });
  }

  private refreshHud(): void {
    const run = gameSession.getSnapshot();
    if (!run) {
      return;
    }

    const inventoryLine = Object.entries(run.inventory)
      .map(([id, count]) => `${id.split('-')[0]}:${count}`)
      .join('  ');

    this.hudText.setText(
      `Score: ${run.points}\nConnections: ${run.connections} / ${gameConfig.maxEncountersBeforeCheckout} to checkout\nInventory: ${inventoryLine}`,
    );
  }

  private handleMovement(): void {
    const keyboardVector = new Phaser.Math.Vector2(
      Number(this.movementKeys.D.isDown || this.movementKeys.RIGHT.isDown) -
        Number(this.movementKeys.A.isDown || this.movementKeys.LEFT.isDown),
      Number(this.movementKeys.S.isDown || this.movementKeys.DOWN.isDown) -
        Number(this.movementKeys.W.isDown || this.movementKeys.UP.isDown),
    );

    const hasKeyboardMovement = keyboardVector.lengthSq() > 0;
    if (hasKeyboardMovement) {
      keyboardVector.normalize();
    }

    const movement = hasKeyboardMovement ? keyboardVector : this.virtualControls.getMovementVector();

    const speed = 190;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(movement.x * speed, movement.y * speed);

    const isMoving = movement.lengthSq() > 0.02;

    if (isMoving !== this.moving) {
      this.moving = isMoving;
      this.playCharacterAnimation(isMoving);
    }

    if (isMoving) {
      const nextFacing = this.resolveFacingFromVector(movement);
      if (nextFacing !== this.facing) {
        this.facing = nextFacing;
        this.playCharacterAnimation(this.moving);
      }
    }
  }

  private resolveFacingFromVector(vector: Phaser.Math.Vector2): PlayerFacing {
    if (Math.abs(vector.x) > Math.abs(vector.y)) {
      return vector.x < 0 ? 'left' : 'right';
    }

    return vector.y < 0 ? 'up' : 'down';
  }

  private playCharacterAnimation(isMoving: boolean): void {
    if (this.facing === 'left') {
      this.player.setFlipX(true);
    } else {
      this.player.setFlipX(false);
    }

    const animationKey = animationKeyForState(isMoving, this.facing);
    if (this.anims.exists(animationKey)) {
      this.player.anims.play(animationKey, true);
    }
  }

  private updatePrompt(): void {
    const nearby = this.findNearbyNode();
    if (!nearby) {
      this.promptText.setText('Move to a room and press E / SPACE / ACT');
      return;
    }

    const roomTypeLabel =
      nearby.type === 'encounter'
        ? 'Encounter'
        : nearby.type === 'shop'
          ? 'Shop'
          : nearby.type === 'checkout'
            ? 'Checkout'
            : 'Lounge';

    this.promptText.setText(`${nearby.name} (${roomTypeLabel})  •  Press E / SPACE / ACT`);
  }

  private handleActions(): void {
    const keyPressed =
      Phaser.Input.Keyboard.JustDown(this.movementKeys.E) ||
      Phaser.Input.Keyboard.JustDown(this.movementKeys.SPACE);
    const actionPressed = keyPressed || this.virtualControls.consumeActionPressed();

    if (!actionPressed) {
      return;
    }

    const nearby = this.findNearbyNode();
    if (!nearby) {
      audioSystem.playDeny();
      this.flashStatus('No room in range. Move closer.');
      return;
    }

    audioSystem.playUiTap();
    gameSession.visitRoom(nearby.id);

    switch (nearby.type) {
      case 'encounter':
        this.scene.start(SCENE_KEYS.Encounter, { roomId: nearby.id });
        return;
      case 'shop':
        this.scene.start(SCENE_KEYS.Shop, { roomId: nearby.id });
        return;
      case 'checkout': {
        const run = gameSession.getSnapshot();
        if (!run?.checkoutUnlocked) {
          const remaining = Math.max(0, gameConfig.maxEncountersBeforeCheckout - (run?.connections ?? 0));
          audioSystem.playDeny();
          this.flashStatus(`Checkout locked: ${remaining} more connection(s) needed.`);
          return;
        }

        this.scene.start(SCENE_KEYS.CheckoutReflex);
        return;
      }
      case 'lounge':
        this.flashStatus('Lounge pause: breathe, then head to another room.');
        return;
      default:
        return;
    }
  }

  private findNearbyNode(): RoomNode | null {
    let nearest: RoomNode | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const node of roomNodes) {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, node.x, node.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = node;
      }
    }

    return nearestDistance <= 54 ? nearest : null;
  }

  private flashStatus(message: string): void {
    this.statusText.setText(message);
    this.statusText.setAlpha(1);

    this.tweens.add({
      targets: this.statusText,
      alpha: 0,
      duration: 1500,
      ease: 'Quad.easeIn',
    });
  }
}