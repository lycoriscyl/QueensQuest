import Phaser from 'phaser';

export class VirtualControls {
  private readonly base: Phaser.GameObjects.Arc;

  private readonly knob: Phaser.GameObjects.Arc;

  private readonly actionButton: Phaser.GameObjects.Arc;

  private readonly actionLabel: Phaser.GameObjects.Text;

  private readonly radius = 56;

  private readonly knobRadius = 26;

  private movementPointerId: number | null = null;

  private readonly movement = new Phaser.Math.Vector2();

  private actionPressed = false;

  private enabled = true;

  constructor(private readonly scene: Phaser.Scene) {
    const width = scene.scale.width;
    const height = scene.scale.height;

    this.base = scene.add
      .circle(112, height - 112, this.radius, 0x121b2b, 0.5)
      .setScrollFactor(0)
      .setDepth(25);

    this.knob = scene.add
      .circle(112, height - 112, this.knobRadius, 0x9cc9ff, 0.8)
      .setScrollFactor(0)
      .setDepth(26);

    this.actionButton = scene.add
      .circle(width - 112, height - 122, 48, 0x304f78, 0.8)
      .setScrollFactor(0)
      .setDepth(25)
      .setInteractive({ useHandCursor: true });

    this.actionLabel = scene.add
      .text(width - 112, height - 122, 'ACT', {
        fontFamily: 'Trebuchet MS',
        fontSize: '18px',
        color: '#e9f2ff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(26);

    this.wireInput();

    scene.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
  }

  getMovementVector(): Phaser.Math.Vector2 {
    return this.movement.clone();
  }

  consumeActionPressed(): boolean {
    const value = this.actionPressed;
    this.actionPressed = false;
    return value;
  }

  setVisible(visible: boolean): void {
    this.base.setVisible(visible);
    this.knob.setVisible(visible);
    this.actionButton.setVisible(visible);
    this.actionLabel.setVisible(visible);
    this.enabled = visible;

    if (!visible) {
      this.movement.set(0, 0);
    }
  }

  destroy(): void {
    this.scene.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.base.destroy();
    this.knob.destroy();
    this.actionButton.destroy();
    this.actionLabel.destroy();
  }

  private wireInput(): void {
    const pointerMove = (pointer: Phaser.Input.Pointer): void => {
      if (!this.enabled) {
        return;
      }

      if (this.movementPointerId !== pointer.id) {
        return;
      }

      const dx = pointer.worldX - this.base.x;
      const dy = pointer.worldY - this.base.y;
      const vector = new Phaser.Math.Vector2(dx, dy);
      const clamped = vector.clone().limit(this.radius);

      this.knob.setPosition(this.base.x + clamped.x, this.base.y + clamped.y);

      if (vector.lengthSq() > 0) {
        this.movement.copy(vector.normalize());
      }
    };

    const pointerUp = (pointer: Phaser.Input.Pointer): void => {
      if (this.movementPointerId === pointer.id) {
        this.movementPointerId = null;
        this.movement.set(0, 0);
        this.knob.setPosition(this.base.x, this.base.y);
      }
    };

    this.scene.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      if (!this.enabled) {
        return;
      }

      if (pointer.x < this.scene.scale.width * 0.45 && this.movementPointerId === null) {
        this.movementPointerId = pointer.id;
        pointerMove(pointer);
      }
    });

    this.scene.input.on(Phaser.Input.Events.POINTER_MOVE, pointerMove);
    this.scene.input.on(Phaser.Input.Events.POINTER_UP, pointerUp);

    this.actionButton
      .on(Phaser.Input.Events.POINTER_DOWN, () => {
        if (!this.enabled) {
          return;
        }

        this.actionPressed = true;
        this.actionButton.setFillStyle(0x4f7cb4, 0.95);
      })
      .on(Phaser.Input.Events.POINTER_UP, () => {
        this.actionButton.setFillStyle(0x304f78, 0.8);
      })
      .on(Phaser.Input.Events.POINTER_OUT, () => {
        this.actionButton.setFillStyle(0x304f78, 0.8);
      });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    const { width, height } = gameSize;
    this.base.setPosition(112, height - 112);
    this.knob.setPosition(112, height - 112);
    this.actionButton.setPosition(width - 112, height - 122);
    this.actionLabel.setPosition(width - 112, height - 122);
  }
}