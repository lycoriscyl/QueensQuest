import Phaser from 'phaser';
import { gameSession } from '../systems/session';
import { SCENE_KEYS } from '../scene-keys';
import { createPanel, createTextButton } from '../ui/button';
import { audioSystem } from '../systems/audio';

export class ShopScene extends Phaser.Scene {
  private statusText!: Phaser.GameObjects.Text;

  private priceTexts = new Map<string, Phaser.GameObjects.Text>();

  constructor() {
    super(SCENE_KEYS.Shop);
  }

  create(): void {
    const run = gameSession.getSnapshot();
    if (!run) {
      this.scene.start(SCENE_KEYS.MainMenu);
      return;
    }

    audioSystem.configure(gameSession.isSoundEnabled());
    audioSystem.registerScene(this);

    this.cameras.main.setBackgroundColor('#122230');

    createPanel(this, 42, 30, this.scale.width - 84, this.scale.height - 60);

    this.add
      .text(70, 68, 'Relaxation Spa', {
        fontFamily: 'Trebuchet MS',
        fontSize: '46px',
        color: '#ecf6ff',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(70, 110, 'Spend points to restock services before your next encounter.', {
        fontFamily: 'Trebuchet MS',
        fontSize: '20px',
        color: '#b4cde6',
      })
      .setOrigin(0, 0.5);

    const catalog = gameSession.getServiceCatalog();

    catalog.forEach((service, index) => {
      const y = 200 + index * 108;
      const priceText = this.add
        .text(70, y, '', {
          fontFamily: 'Trebuchet MS',
          fontSize: '26px',
          color: '#ddeefd',
        })
        .setOrigin(0, 0.5);

      this.priceTexts.set(service.id, priceText);

      this.add
        .text(70, y + 30, service.description, {
          fontFamily: 'Trebuchet MS',
          fontSize: '18px',
          color: '#9cc1e0',
        })
        .setOrigin(0, 0.5);

      createTextButton(this, 980, y + 12, 'Buy +1', () => {
        const purchased = gameSession.purchaseService(service.id);
        audioSystem.playPurchase(purchased);
        this.statusText.setText(purchased ? `${service.displayName} purchased.` : 'Not enough points.');
        this.refreshStatus();
      }, { width: 190, height: 56, fontSize: '18px' });
    });

    this.statusText = this.add
      .text(70, this.scale.height - 128, '', {
        fontFamily: 'Trebuchet MS',
        fontSize: '20px',
        color: '#e3f2ff',
      })
      .setOrigin(0, 0.5);

    createTextButton(this, this.scale.width - 170, this.scale.height - 78, 'Return', () => {
      audioSystem.playUiTap();
      this.scene.start(SCENE_KEYS.Overworld);
    }, { width: 180, height: 54 });

    this.refreshStatus();
  }

  private refreshStatus(): void {
    const run = gameSession.getSnapshot();
    if (!run) {
      return;
    }

    for (const service of gameSession.getServiceCatalog()) {
      const priceText = this.priceTexts.get(service.id);
      if (priceText) {
        priceText.setText(`${service.displayName}  •  ${gameSession.getServiceCost(service.id)} pts`);
      }
    }

    const inventoryLine = Object.entries(run.inventory)
      .map(([id, count]) => `${id.split('-')[0]}:${count}`)
      .join('  ');

    this.statusText.setText(`Points: ${run.points}   |   Inventory: ${inventoryLine}`);
  }
}