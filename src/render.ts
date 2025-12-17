import type { GameState, Player, Mood, SessionPhase } from './types';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;

// Colors
const COLORS = {
  background: '#1a1a2e',
  table: '#4a3728',
  tableEdge: '#2d1f16',
  tableFelt: '#1e5631',

  // Mood colors for player indicators
  mood: {
    engaged: '#4ade80',
    distracted: '#fbbf24',
    tired: '#94a3b8',
    hangry: '#f87171',
    frustrated: '#ef4444',
    excited: '#a78bfa',
  } as Record<Mood, string>,

  text: '#f5f5f5',
  textDim: '#9ca3af',
  uiPanel: 'rgba(0, 0, 0, 0.7)',
};

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;
  private animationTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.canvas.width = CANVAS_WIDTH;
    this.canvas.height = CANVAS_HEIGHT;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2d context');
    this.ctx = ctx;
  }

  render(state: GameState, deltaTime: number): void {
    this.animationTime += deltaTime;

    // Clear
    this.ctx.fillStyle = COLORS.background;
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw scene layers
    this.drawTable(state);
    this.drawSnacks(state);
    this.drawDice(state);
    this.drawPlayers(state);
    this.drawGM(state);
    this.drawUI(state);
  }

  private drawTable(state: GameState): void {
    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;

    // Table shadow
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    this.ctx.beginPath();
    this.ctx.ellipse(cx + 5, cy + 10, 250, 150, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Table edge
    this.ctx.fillStyle = COLORS.tableEdge;
    this.ctx.beginPath();
    this.ctx.ellipse(cx, cy, 250, 150, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Table surface
    this.ctx.fillStyle = COLORS.table;
    this.ctx.beginPath();
    this.ctx.ellipse(cx, cy - 5, 240, 140, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Felt/map area in center
    if (state.table.ambiance.candlesLit) {
      // Warm glow on table
      const gradient = this.ctx.createRadialGradient(cx, cy - 5, 0, cx, cy - 5, 120);
      gradient.addColorStop(0, 'rgba(255, 180, 100, 0.2)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      this.ctx.fillStyle = gradient;
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy - 5, 120, 80, 0, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Battle map in center
    this.ctx.fillStyle = '#e8dcc4';
    this.ctx.beginPath();
    this.ctx.ellipse(cx, cy - 5, 100, 60, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Grid lines on map
    this.ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    this.ctx.lineWidth = 1;
    for (let x = cx - 90; x < cx + 90; x += 20) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, cy - 55);
      this.ctx.lineTo(x, cy + 45);
      this.ctx.stroke();
    }
    for (let y = cy - 55; y < cy + 55; y += 15) {
      this.ctx.beginPath();
      this.ctx.moveTo(cx - 90, y);
      this.ctx.lineTo(cx + 90, y);
      this.ctx.stroke();
    }
  }

  private drawSnacks(state: GameState): void {
    const { snacks } = state.table;
    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;

    // Chip bowl (top right of table)
    if (snacks.chips > 0) {
      this.ctx.fillStyle = '#8b7355';
      this.ctx.beginPath();
      this.ctx.ellipse(cx + 160, cy - 60, 25, 15, 0, 0, Math.PI * 2);
      this.ctx.fill();

      // Chips
      this.ctx.fillStyle = '#daa520';
      const chipHeight = (snacks.chips / 100) * 12;
      this.ctx.beginPath();
      this.ctx.ellipse(cx + 160, cy - 60 - chipHeight, 20, 10, 0, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Pizza box (if ordered)
    if (snacks.pizza > 0) {
      this.ctx.fillStyle = '#d4a574';
      this.ctx.fillRect(cx - 180, cy + 40, 50, 40);
      this.ctx.strokeStyle = '#8b6914';
      this.ctx.strokeRect(cx - 180, cy + 40, 50, 40);

      // Pizza slices indicator
      this.ctx.fillStyle = COLORS.text;
      this.ctx.font = '12px Georgia';
      this.ctx.fillText(`${snacks.pizza}`, cx - 160, cy + 65);
    }

    // Drink cans scattered
    const drinkPositions = [
      { x: cx - 140, y: cy - 80 },
      { x: cx + 180, y: cy + 20 },
      { x: cx - 200, y: cy - 20 },
    ];
    for (let i = 0; i < Math.min(snacks.drinks, 3); i++) {
      const pos = drinkPositions[i];
      this.ctx.fillStyle = '#c41e3a';
      this.ctx.fillRect(pos.x, pos.y, 12, 20);
      this.ctx.fillStyle = '#f5f5f5';
      this.ctx.fillRect(pos.x + 2, pos.y + 2, 8, 4);
    }
  }

  private drawDice(state: GameState): void {
    const { dice } = state.table;
    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;

    // Draw a d20 in the center
    const diceX = cx + 30;
    const diceY = cy - 20;
    const size = 24;

    // Dice body
    this.ctx.fillStyle = '#1e40af';
    this.ctx.beginPath();
    this.ctx.moveTo(diceX, diceY - size);
    this.ctx.lineTo(diceX + size, diceY);
    this.ctx.lineTo(diceX, diceY + size * 0.7);
    this.ctx.lineTo(diceX - size, diceY);
    this.ctx.closePath();
    this.ctx.fill();

    // Number on dice
    if (dice.lastRoll !== null) {
      this.ctx.fillStyle = '#fff';
      this.ctx.font = 'bold 14px Georgia';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(dice.lastRoll.toString(), diceX, diceY + 5);
    }
  }

  private drawPlayers(state: GameState): void {
    state.players.forEach(player => this.drawPlayer(player));
  }

  private drawPlayer(player: Player): void {
    const pos = this.getPlayerPosition(player.seatPosition);

    // Player "token" - a simple figure
    const size = 40;

    // Mood glow
    const glowIntensity = 0.3 + Math.sin(this.animationTime * 0.003) * 0.1;
    this.ctx.shadowBlur = 15;
    this.ctx.shadowColor = COLORS.mood[player.mood];

    // Body
    this.ctx.fillStyle = COLORS.mood[player.mood];
    this.ctx.beginPath();
    this.ctx.arc(pos.x, pos.y - size / 2, size / 3, 0, Math.PI * 2);
    this.ctx.fill();

    // Reset shadow
    this.ctx.shadowBlur = 0;

    // Shoulders/body
    this.ctx.fillStyle = '#374151';
    this.ctx.beginPath();
    this.ctx.ellipse(pos.x, pos.y + 5, size / 2, size / 4, 0, 0, Math.PI);
    this.ctx.fill();

    // Player name
    this.ctx.fillStyle = COLORS.text;
    this.ctx.font = '12px Georgia';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(player.name, pos.x, pos.y + 35);

    // Character name
    this.ctx.fillStyle = COLORS.textDim;
    this.ctx.font = 'italic 10px Georgia';
    this.ctx.fillText(`"${player.characterName}"`, pos.x, pos.y + 48);

    // Status indicators
    this.drawPlayerBars(player, pos);

    // Action indicator
    if (player.isTalking) {
      this.drawSpeechBubble(pos.x + 30, pos.y - 40);
    }
    if (player.isRolling) {
      this.drawRollingIndicator(pos.x - 30, pos.y - 20);
    }
  }

  private drawGM(state: GameState): void {
    const gm = state.gm;
    const pos = { x: CANVAS_WIDTH / 2, y: 80 };

    // GM screen
    this.ctx.fillStyle = '#1f2937';
    this.ctx.fillRect(pos.x - 80, pos.y + 20, 160, 40);
    this.ctx.fillStyle = '#4b5563';
    this.ctx.fillRect(pos.x - 75, pos.y + 25, 150, 30);

    // GM figure (larger)
    const size = 50;

    // Mood glow
    this.ctx.shadowBlur = 20;
    this.ctx.shadowColor = COLORS.mood[gm.mood];

    this.ctx.fillStyle = COLORS.mood[gm.mood];
    this.ctx.beginPath();
    this.ctx.arc(pos.x, pos.y - size / 2, size / 2.5, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.shadowBlur = 0;

    // Body
    this.ctx.fillStyle = '#1f2937';
    this.ctx.beginPath();
    this.ctx.ellipse(pos.x, pos.y + 10, size / 1.5, size / 3, 0, 0, Math.PI);
    this.ctx.fill();

    // Crown/GM indicator
    this.ctx.fillStyle = '#fbbf24';
    this.ctx.beginPath();
    this.ctx.moveTo(pos.x - 15, pos.y - 55);
    this.ctx.lineTo(pos.x - 10, pos.y - 45);
    this.ctx.lineTo(pos.x, pos.y - 55);
    this.ctx.lineTo(pos.x + 10, pos.y - 45);
    this.ctx.lineTo(pos.x + 15, pos.y - 55);
    this.ctx.lineTo(pos.x + 15, pos.y - 42);
    this.ctx.lineTo(pos.x - 15, pos.y - 42);
    this.ctx.closePath();
    this.ctx.fill();

    // Name
    this.ctx.fillStyle = COLORS.text;
    this.ctx.font = 'bold 14px Georgia';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('GM ' + gm.name, pos.x, pos.y + 75);

    // Stress bar
    this.drawBar(pos.x - 30, pos.y + 82, 60, 6, gm.stress / 100, '#ef4444', 'Stress');
  }

  private drawPlayerBars(player: Player, pos: { x: number; y: number }): void {
    const barWidth = 50;
    const barHeight = 4;
    const startY = pos.y + 55;

    // Energy bar
    this.drawBar(pos.x - barWidth / 2, startY, barWidth, barHeight, player.energy / 100, '#60a5fa', '');

    // Hunger bar (inverted - red when high)
    this.drawBar(
      pos.x - barWidth / 2,
      startY + 8,
      barWidth,
      barHeight,
      player.hunger / 100,
      player.hunger > 60 ? '#ef4444' : '#4ade80',
      ''
    );
  }

  private drawBar(
    x: number,
    y: number,
    width: number,
    height: number,
    fill: number,
    color: string,
    _label: string
  ): void {
    // Background
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.ctx.fillRect(x, y, width, height);

    // Fill
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, width * Math.max(0, Math.min(1, fill)), height);
  }

  private drawSpeechBubble(x: number, y: number): void {
    this.ctx.fillStyle = '#fff';
    this.ctx.beginPath();
    this.ctx.ellipse(x, y, 15, 10, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Dots
    this.ctx.fillStyle = '#333';
    const dotPhase = Math.floor(this.animationTime / 300) % 3;
    for (let i = 0; i < 3; i++) {
      const alpha = i === dotPhase ? 1 : 0.3;
      this.ctx.globalAlpha = alpha;
      this.ctx.beginPath();
      this.ctx.arc(x - 8 + i * 8, y, 2, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.globalAlpha = 1;
  }

  private drawRollingIndicator(x: number, y: number): void {
    const rotation = this.animationTime * 0.01;
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(rotation);

    this.ctx.fillStyle = '#fbbf24';
    this.ctx.fillRect(-8, -8, 16, 16);

    this.ctx.restore();
  }

  private getPlayerPosition(seat: Player['seatPosition']): { x: number; y: number } {
    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;

    switch (seat) {
      case 'top':
        return { x: cx, y: cy - 180 };
      case 'bottom':
        return { x: cx, y: cy + 180 };
      case 'left':
        return { x: cx - 280, y: cy };
      case 'right':
        return { x: cx + 280, y: cy };
    }
  }

  private drawUI(state: GameState): void {
    // Top bar - session info
    this.ctx.fillStyle = COLORS.uiPanel;
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, 40);

    this.ctx.fillStyle = COLORS.text;
    this.ctx.font = '14px Georgia';
    this.ctx.textAlign = 'left';

    // Phase
    this.ctx.fillText(`Phase: ${this.formatPhase(state.phase)}`, 15, 26);

    // Session time
    const hours = Math.floor(state.sessionTimeElapsed / 60);
    const mins = state.sessionTimeElapsed % 60;
    this.ctx.textAlign = 'center';
    this.ctx.fillText(`Session Time: ${hours}h ${mins.toFixed(0)}m`, CANVAS_WIDTH / 2, 26);

    // Vibes meter
    this.ctx.textAlign = 'right';
    this.ctx.fillText(`Vibes: ${state.overallVibes.toFixed(0)}%`, CANVAS_WIDTH - 15, 26);

    // Vibes bar
    this.drawBar(CANVAS_WIDTH - 120, 30, 100, 6, state.overallVibes / 100, this.getVibesColor(state.overallVibes), '');

    // Bottom panel - current scene
    this.ctx.fillStyle = COLORS.uiPanel;
    this.ctx.fillRect(0, CANVAS_HEIGHT - 60, CANVAS_WIDTH, 60);

    this.ctx.fillStyle = COLORS.text;
    this.ctx.font = 'italic 14px Georgia';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(`"${state.story.currentScene}"`, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 35);

    // Tension indicator
    this.ctx.font = '12px Georgia';
    this.ctx.fillStyle = COLORS.textDim;
    this.ctx.fillText(`Tension: ${state.story.tension}%`, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 15);
  }

  private formatPhase(phase: SessionPhase): string {
    const labels: Record<SessionPhase, string> = {
      arriving: 'Players Arriving',
      setup: 'Setting Up',
      roleplay: 'Roleplaying',
      combat: 'Combat',
      break: 'Break Time',
      climax: 'Climactic Moment!',
      wrapup: 'Wrapping Up',
    };
    return labels[phase];
  }

  private getVibesColor(vibes: number): string {
    if (vibes >= 70) return '#4ade80';
    if (vibes >= 40) return '#fbbf24';
    return '#ef4444';
  }
}
