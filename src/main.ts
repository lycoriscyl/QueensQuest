import './style.css';
import Phaser from 'phaser';
import { phaserGameConfig } from './game/phaser-config';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('Missing #app container element.');
}

app.innerHTML = '<div id="game-shell"><div id="game"></div></div>';

void new Phaser.Game(phaserGameConfig);