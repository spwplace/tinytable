import type { PlayerAction, GameState } from './types';

export type ActionCallback = (action: PlayerAction) => void;

interface ActionButton {
  label: string;
  action: PlayerAction;
  icon: string;
  cooldown?: number;
  condition?: (state: GameState) => boolean;
}

const ACTIONS: ActionButton[] = [
  { label: 'Order Pizza', action: { type: 'order_pizza' }, icon: '🍕', cooldown: 60000 },
  { label: 'Refill Chips', action: { type: 'refill_chips' }, icon: '🥔', cooldown: 30000 },
  { label: 'Get Drinks', action: { type: 'get_drinks' }, icon: '🥤', cooldown: 45000 },
  { label: 'Suggest Break', action: { type: 'suggest_break' }, icon: '☕', cooldown: 120000 },
  { label: 'Toggle Music', action: { type: 'play_music' }, icon: '🎵' },
  { label: 'Toggle Lights', action: { type: 'dim_lights' }, icon: '💡' },
  { label: 'Light Candles', action: { type: 'light_candles' }, icon: '🕯️' },
  { label: 'Call for Roll', action: { type: 'call_for_roll' }, icon: '🎲', cooldown: 10000 },
];

export class InputManager {
  private container: HTMLElement;
  private callback: ActionCallback;
  private cooldowns: Map<string, number> = new Map();
  private buttons: Map<string, HTMLButtonElement> = new Map();

  constructor(gameContainer: HTMLElement, callback: ActionCallback) {
    this.callback = callback;

    // Create action panel
    this.container = document.createElement('div');
    this.container.id = 'action-panel';
    this.container.style.cssText = `
      position: absolute;
      bottom: 70px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: center;
      max-width: 700px;
      padding: 10px;
      background: rgba(0, 0, 0, 0.6);
      border-radius: 8px;
    `;

    ACTIONS.forEach(actionDef => {
      const btn = this.createButton(actionDef);
      this.container.appendChild(btn);
      this.buttons.set(actionDef.label, btn);
    });

    gameContainer.appendChild(this.container);
  }

  private createButton(actionDef: ActionButton): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.textContent = `${actionDef.icon} ${actionDef.label}`;
    btn.style.cssText = `
      padding: 8px 12px;
      font-family: Georgia, serif;
      font-size: 12px;
      background: #374151;
      color: #f5f5f5;
      border: 1px solid #4b5563;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.2s;
    `;

    btn.addEventListener('mouseenter', () => {
      if (!btn.disabled) {
        btn.style.background = '#4b5563';
        btn.style.borderColor = '#6b7280';
      }
    });

    btn.addEventListener('mouseleave', () => {
      if (!btn.disabled) {
        btn.style.background = '#374151';
        btn.style.borderColor = '#4b5563';
      }
    });

    btn.addEventListener('click', () => {
      if (this.cooldowns.has(actionDef.label)) return;

      this.callback(actionDef.action);

      if (actionDef.cooldown) {
        this.setCooldown(actionDef.label, btn, actionDef.cooldown);
      }
    });

    return btn;
  }

  private setCooldown(label: string, btn: HTMLButtonElement, duration: number): void {
    btn.disabled = true;
    btn.style.opacity = '0.5';
    btn.style.cursor = 'not-allowed';

    this.cooldowns.set(label, Date.now() + duration);

    const updateCooldown = () => {
      const remaining = (this.cooldowns.get(label) || 0) - Date.now();
      if (remaining <= 0) {
        this.cooldowns.delete(label);
        btn.disabled = false;
        btn.style.opacity = '1';
        btn.style.cursor = 'pointer';
      } else {
        const seconds = Math.ceil(remaining / 1000);
        btn.style.opacity = '0.5';
        requestAnimationFrame(updateCooldown);
      }
    };

    requestAnimationFrame(updateCooldown);
  }

  update(_state: GameState): void {
    // Could update button states based on game state
    // e.g., disable "Order Pizza" if pizza already ordered
  }
}
