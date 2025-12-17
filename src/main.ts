import { Renderer } from './render';
import { createInitialState } from './state';
import { tick, applyAction } from './simulation';
import { InputManager } from './input';
import type { GameState } from './types';

class Game {
  private canvas: HTMLCanvasElement;
  private renderer: Renderer;
  private inputManager: InputManager;
  private state: GameState;
  private lastTime = 0;
  private running = false;

  constructor() {
    // Get canvas
    const canvas = document.getElementById('game') as HTMLCanvasElement;
    if (!canvas) throw new Error('Canvas not found');
    this.canvas = canvas;

    // Initialize renderer
    this.renderer = new Renderer(canvas);

    // Initialize state
    this.state = createInitialState();

    // Initialize input
    const container = document.getElementById('game-container');
    if (!container) throw new Error('Game container not found');

    this.inputManager = new InputManager(container, action => {
      this.state = applyAction(this.state, action);
    });

    // Create event display
    this.createEventDisplay(container);
  }

  private createEventDisplay(container: HTMLElement): void {
    const eventDiv = document.createElement('div');
    eventDiv.id = 'event-display';
    eventDiv.style.cssText = `
      position: absolute;
      top: 50px;
      left: 50%;
      transform: translateX(-50%);
      padding: 12px 24px;
      background: rgba(0, 0, 0, 0.8);
      color: #f5f5f5;
      font-family: Georgia, serif;
      font-size: 16px;
      border-radius: 8px;
      opacity: 0;
      transition: opacity 0.3s;
      pointer-events: none;
      text-align: center;
      max-width: 400px;
    `;
    container.appendChild(eventDiv);
  }

  private showEvent(title: string, description: string, type: 'positive' | 'negative' | 'neutral'): void {
    const eventDiv = document.getElementById('event-display');
    if (!eventDiv) return;

    const colors = {
      positive: '#4ade80',
      negative: '#f87171',
      neutral: '#fbbf24',
    };

    eventDiv.innerHTML = `
      <div style="color: ${colors[type]}; font-weight: bold; margin-bottom: 4px;">${title}</div>
      <div style="font-size: 14px; opacity: 0.9;">${description}</div>
    `;
    eventDiv.style.opacity = '1';
    eventDiv.style.borderColor = colors[type];

    setTimeout(() => {
      eventDiv.style.opacity = '0';
    }, 3000);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.gameLoop(this.lastTime);

    console.log('TinyTable started! Manage the session and keep the vibes high.');
  }

  private lastEventCount = 0;

  private gameLoop(currentTime: number): void {
    if (!this.running) return;

    const deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;

    // Update simulation
    this.state = tick(this.state, deltaTime);

    // Check for new events
    if (this.state.eventLog.length > this.lastEventCount) {
      const newEvent = this.state.eventLog[this.state.eventLog.length - 1];
      this.showEvent(newEvent.title, newEvent.description, newEvent.type);
      this.lastEventCount = this.state.eventLog.length;
    }

    // Update input manager
    this.inputManager.update(this.state);

    // Render
    this.renderer.render(this.state, deltaTime);

    // Check for game end
    if (this.state.sessionTimeElapsed >= this.state.sessionDuration) {
      this.endSession();
      return;
    }

    requestAnimationFrame(t => this.gameLoop(t));
  }

  private endSession(): void {
    this.running = false;

    // Show end screen
    const container = document.getElementById('game-container');
    if (!container) return;

    const endScreen = document.createElement('div');
    endScreen.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.9);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      color: #f5f5f5;
      font-family: Georgia, serif;
    `;

    const finalVibes = this.state.overallVibes;
    const willReturn = this.state.willReturnNextWeek;

    endScreen.innerHTML = `
      <h1 style="font-size: 36px; margin-bottom: 20px;">Session Complete!</h1>
      <p style="font-size: 24px; margin-bottom: 10px;">Final Vibes: ${finalVibes.toFixed(0)}%</p>
      <p style="font-size: 20px; color: ${willReturn ? '#4ade80' : '#f87171'}; margin-bottom: 30px;">
        ${willReturn ? '✨ Everyone wants to come back next week!' : '😔 Some players might skip next session...'}
      </p>
      <div style="margin-bottom: 20px;">
        <p>Events this session: ${this.state.eventLog.length}</p>
        <p>Pizza slices consumed: ${8 - this.state.table.snacks.pizza}</p>
        <p>GM Stress Level: ${this.state.gm.stress.toFixed(0)}%</p>
      </div>
      <button id="play-again" style="
        padding: 12px 24px;
        font-size: 18px;
        font-family: Georgia, serif;
        background: #4ade80;
        color: #1a1a2e;
        border: none;
        border-radius: 8px;
        cursor: pointer;
      ">Play Again</button>
    `;

    container.appendChild(endScreen);

    document.getElementById('play-again')?.addEventListener('click', () => {
      endScreen.remove();
      this.state = createInitialState();
      this.lastEventCount = 0;
      this.start();
    });
  }
}

// Start the game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  game.start();
});
