import * as THREE from 'three';
import { audio } from './audio';
import { BUILTIN_EVENTS } from './constants';
import { SugorokuScene3D } from './scene3d';
import type {
  BannerState,
  BoardTileData,
  GameScreen,
  GameSettings,
  PlayerRuntime,
  TileEventDef,
  TurnPhase,
} from './types';

interface HopSequence {
  steps: number[]; // tile indices to hop through sequentially
  currentStepIdx: number;
  stepElapsed: number;
  stepDuration: number;
  onComplete: () => void;
}

export class SugorokuEngine {
  private scene3d: SugorokuScene3D;
  private screen: GameScreen = 'title';
  private settings: GameSettings;
  private events: TileEventDef[] = [...BUILTIN_EVENTS];
  private eventsById = new Map<string, TileEventDef>();
  private tiles: BoardTileData[] = [];

  private players: PlayerRuntime[] = [];
  private activePlayerIndex = 0;
  private finishedCount = 0;
  private turnCount = 1;
  private turnPhase: TurnPhase = 'waiting_roll';
  private lastRoll: number | null = null;
  private pendingRoll: number | null = null;
  private phaseTimer = 0;
  private paused = false;

  private autoRollMode: 'off' | 'normal' | 'fast' = 'off';
  private banner: BannerState | null = null;
  private hopSeq: HopSequence | null = null;
  private diceAnchorTile = 0;
  private chainEventDepth = 0;
  private isBonusRollPending = false;
  private catchUpBurstActive = false;
  private inCatchUpTurn = false;

  private onUiChange: () => void;

  constructor(scene3d: SugorokuScene3D, initialSettings: GameSettings, onUiChange: () => void) {
    this.scene3d = scene3d;
    this.settings = initialSettings;
    this.onUiChange = onUiChange;
    this.rebuildEventMap();
    this.rebuildBoardPreview();
    this.resetMatch(false);
  }

  setCustomEvents(customEvents: TileEventDef[]): void {
    this.events = [...BUILTIN_EVENTS, ...customEvents];
    this.rebuildEventMap();
    this.rebuildBoardPreview();
  }

  getEvents(): TileEventDef[] {
    return this.events;
  }

  getEventsMap(): Map<string, TileEventDef> {
    return this.eventsById;
  }

  addCustomEvent(ev: TileEventDef): void {
    this.events.push(ev);
    if (!this.settings.enabledEventIds.includes(ev.id)) {
      this.settings.enabledEventIds.push(ev.id);
    }
    this.rebuildEventMap();
    this.rebuildBoardPreview();
    this.onUiChange();
  }

  removeCustomEvent(id: string): void {
    this.events = this.events.filter((e) => e.id !== id || e.isBuiltin);
    this.settings.enabledEventIds = this.settings.enabledEventIds.filter((eid) => eid !== id);
    for (const [k, v] of Object.entries(this.settings.tileAssignments)) {
      if (v === id) {
        this.settings.tileAssignments[Number(k)] = 'normal';
      }
    }
    this.rebuildEventMap();
    this.rebuildBoardPreview();
    this.onUiChange();
  }

  getSettings(): GameSettings {
    return this.settings;
  }

  updateSettings(next: GameSettings): void {
    this.settings = next;
    this.rebuildBoardPreview();
    if (this.screen === 'title' || this.screen === 'setup') {
      this.resetMatch(false);
    }
    this.onUiChange();
  }

  setEqualizeJoinRolls(enabled: boolean): void {
    this.settings.equalizeJoinRolls = enabled;
    if (!enabled) {
      this.catchUpBurstActive = false;
      this.inCatchUpTurn = false;
    } else {
      const active = this.getActivePlayer();
      if (active?.isLateJoiner && this.getMaxOtherTurns(active.index) - active.turnsTaken >= 2) {
        this.inCatchUpTurn = true;
      }
    }
    this.onUiChange();
  }

  setExactGoal(enabled: boolean): void {
    this.settings.exactGoal = enabled;
    this.onUiChange();
  }

  getMaxOtherTurns(playerIndex: number): number {
    let max = 0;
    for (const p of this.players) {
      if (p.index !== playerIndex && p.turnsTaken > max) {
        max = p.turnsTaken;
      }
    }
    return max;
  }

  getMaxCurrentTurns(): number {
    let max = 0;
    for (const p of this.players) {
      if (p.turnsTaken > max) {
        max = p.turnsTaken;
      }
    }
    return max;
  }

  getRemainingCatchUpRolls(player: PlayerRuntime | null): number {
    if (!player || player.finished || !this.settings.equalizeJoinRolls || !player.isLateJoiner) {
      return 0;
    }
    const diff = Math.max(0, this.getMaxOtherTurns(player.index) - player.turnsTaken);
    if (player.index === this.activePlayerIndex && this.inCatchUpTurn) {
      return diff;
    }
    return diff >= 2 ? diff : 0;
  }

  isCatchUpBurstActive(): boolean {
    return this.catchUpBurstActive;
  }

  getSuggestedJoinPositions(): { start: number; tail: number; average: number } {
    const maxTile = Math.max(0, this.settings.tileCount - 1);
    const unfinished = this.players.filter((p) => !p.finished);
    const tailRaw =
      unfinished.length > 0
        ? Math.min(...unfinished.map((p) => p.position))
        : 0;
    const sum = this.players.reduce((acc, p) => acc + p.position, 0);
    const avgRaw = this.players.length > 0 ? Math.round(sum / this.players.length) : 0;

    return {
      start: 0,
      tail: Math.max(0, Math.min(maxTile, tailRaw)),
      average: Math.max(0, Math.min(maxTile, avgRaw)),
    };
  }

  addMidGamePlayer(
    config: import('./types').PlayerConfig,
    positionMode: import('./types').MidGameJoinPositionMode
  ): PlayerRuntime | null {
    if (this.players.length >= 100) return null;
    const suggested = this.getSuggestedJoinPositions();
    const startPos = suggested[positionMode];
    const newIndex = this.players.length;
    const cleanName = config.name.trim() || `プレイヤー${newIndex + 1}`;
    const storedConfig: import('./types').PlayerConfig = {
      ...config,
      name: cleanName,
    };

    const nextSettingsPlayers = [...this.settings.players, storedConfig];
    this.settings.players = nextSettingsPlayers;
    this.settings.playerCount = nextSettingsPlayers.length;

    const newPlayer: PlayerRuntime = {
      id: storedConfig.id,
      name: cleanName,
      color: storedConfig.color,
      avatarPreset: storedConfig.avatarPreset,
      avatarDataUrl: storedConfig.avatarDataUrl,
      index: newIndex,
      position: startPos,
      points: 0,
      tileBonusPoints: 0,
      rankPoints: 0,
      rank: null,
      skipNextTurn: false,
      finished: false,
      turnsTaken: 0,
      isLateJoiner: true,
    };

    this.players.push(newPlayer);
    this.scene3d.syncTokens(this.players, this.activePlayerIndex);

    const catchUpCount = this.getMaxOtherTurns(newPlayer.index);
    const posDesc =
      positionMode === 'start'
        ? 'スタート地点（0マス目）から参戦！'
        : `${startPos}マス目（${positionMode === 'tail' ? '最後尾' : '平均位置'}）から参戦！`;
    const rollDesc =
      this.settings.equalizeJoinRolls && catchUpCount >= 2
        ? ` 自分の番に追いつき分（計${catchUpCount}回）振れます！`
        : '';

    this.banner = {
      title: `👋 ${newPlayer.name} が途中参加しました！`,
      desc: `${posDesc}${rollDesc}`,
      tone: 'good',
    };

    this.onUiChange();
    return newPlayer;
  }

  startCatchUpBurst(): void {
    if (this.paused || this.screen !== 'playing' || this.turnPhase !== 'waiting_roll') return;
    const active = this.getActivePlayer();
    if (!active || active.finished) return;
    if (this.getRemainingCatchUpRolls(active) <= 0 && !this.isBonusRollPending) return;
    this.catchUpBurstActive = true;
    this.rollDice();
  }

  rebuildBoardPreview(): void {
    this.tiles = this.scene3d.rebuildBoard(
      this.settings.tileCount,
      this.settings.tileAssignments,
      this.eventsById
    );
  }

  setScreen(next: GameScreen): void {
    this.screen = next;
    if (next === 'setup') {
      this.scene3d.setCameraMode('overview');
    } else if (next === 'playing') {
      this.scene3d.setCameraMode('follow');
    }
    this.onUiChange();
  }

  getScreen(): GameScreen {
    return this.screen;
  }

  getPlayers(): PlayerRuntime[] {
    return this.players;
  }

  getActivePlayer(): PlayerRuntime | null {
    return this.players[this.activePlayerIndex] || null;
  }

  getTurnPhase(): TurnPhase {
    return this.turnPhase;
  }

  getTurnCount(): number {
    return this.turnCount;
  }

  getFinishedCount(): number {
    return this.finishedCount;
  }

  getLastRoll(): number | null {
    return this.lastRoll;
  }

  getBanner(): BannerState | null {
    return this.banner;
  }

  getAutoRollMode(): 'off' | 'normal' | 'fast' {
    return this.autoRollMode;
  }

  cycleAutoRollMode(): 'off' | 'normal' | 'fast' {
    if (this.autoRollMode === 'off') this.autoRollMode = 'normal';
    else if (this.autoRollMode === 'normal') this.autoRollMode = 'fast';
    else this.autoRollMode = 'off';
    this.onUiChange();
    return this.autoRollMode;
  }

  startMatch(): void {
    this.rebuildBoardPreview();
    this.resetMatch(true);
    this.screen = 'playing';
    this.scene3d.setCameraMode('follow');
    this.onUiChange();
  }

  resetMatch(announceTurn: boolean): void {
    const count = Math.max(2, Math.min(100, this.settings.playerCount));
    this.players = [];
    for (let i = 0; i < count; i++) {
      const cfg = this.settings.players[i];
      this.players.push({
        id: cfg.id,
        name: cfg.name.trim() || `プレイヤー${i + 1}`,
        color: cfg.color,
        avatarPreset: cfg.avatarPreset,
        avatarDataUrl: cfg.avatarDataUrl,
        index: i,
        position: 0,
        points: 0,
        tileBonusPoints: 0,
        rankPoints: 0,
        rank: null,
        skipNextTurn: false,
        finished: false,
        turnsTaken: 0,
      });
    }
    this.activePlayerIndex = 0;
    this.finishedCount = 0;
    this.turnCount = 1;
    this.turnPhase = 'waiting_roll';
    this.lastRoll = null;
    this.pendingRoll = null;
    this.phaseTimer = 0;
    this.hopSeq = null;
    this.chainEventDepth = 0;
    this.isBonusRollPending = false;
    this.catchUpBurstActive = false;
    this.banner = announceTurn
      ? {
          title: `${this.players[0].name} のターン！`,
          desc: 'サイコロを振って出発しよう！',
          tone: 'neutral',
        }
      : null;

    this.scene3d.updateDiceAnimation(false, 0, 1, 0);
    this.scene3d.syncTokens(this.players, this.activePlayerIndex);
  }

  rollDice(): void {
    if (this.paused || this.screen !== 'playing' || this.turnPhase !== 'waiting_roll') return;
    const player = this.getActivePlayer();
    if (!player || player.finished) return;

    this.chainEventDepth = 0;
    this.pendingRoll = 1 + Math.floor(Math.random() * 6);
    this.lastRoll = null;
    this.diceAnchorTile = player.position;
    this.turnPhase = 'rolling_dice';
    this.phaseTimer = 0;
    if (!this.isBonusRollPending) {
      player.turnsTaken += 1;
    }
    this.isBonusRollPending = false;
    this.banner = {
      title: `${player.name} がサイコロを振った！`,
      desc: '運命の目は…？',
      tone: 'neutral',
    };
    audio.play('dice');
    this.onUiChange();
  }

  finishEarlyAndShowResults(): void {
    if (this.screen !== 'playing') return;
    this.hopSeq = null;
    this.pendingRoll = null;
    this.catchUpBurstActive = false;
    this.isBonusRollPending = false;
    this.scene3d.updateDiceAnimation(false, 0, 1, 0);
    this.screen = 'gameover';
    this.onUiChange();
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  sim(seconds: number): void {
    const fixedDt = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0.0001) {
      const dt = Math.min(fixedDt, remaining);
      this.step(dt, true);
      remaining -= dt;
    }
    this.updateSceneCamera(0.016);
  }

  step(dt: number, headlessSim = false): void {
    if (this.paused) return;

    const baseMul = this.autoRollMode === 'fast' ? 2.6 : 1.0;
    const speedMul = this.catchUpBurstActive ? Math.max(baseMul, 2.2) : baseMul;
    const sdt = dt * speedMul;

    if (this.screen === 'playing') {
      if (this.turnPhase === 'waiting_roll') {
        const active = this.getActivePlayer();
        if (this.catchUpBurstActive) {
          if (active && !active.finished && (this.getRemainingCatchUpRolls(active) > 0 || this.isBonusRollPending)) {
            this.phaseTimer += sdt;
            if (this.phaseTimer >= 0.14) {
              this.rollDice();
            }
          } else {
            this.catchUpBurstActive = false;
          }
        } else if (this.autoRollMode !== 'off') {
          this.phaseTimer += sdt;
          const waitLimit = this.autoRollMode === 'fast' ? 0.14 : 0.45;
          if (this.phaseTimer >= waitLimit) {
            this.rollDice();
          }
        }
      } else if (this.turnPhase === 'rolling_dice') {
        const diceDur = 0.78;
        this.phaseTimer += sdt;
        const progress = Math.min(1, this.phaseTimer / diceDur);
        this.scene3d.updateDiceAnimation(true, progress, this.pendingRoll || 1, this.diceAnchorTile);

        if (this.phaseTimer >= diceDur) {
          const finalRoll = this.pendingRoll || 1;
          this.lastRoll = finalRoll;
          this.pendingRoll = null;
          this.scene3d.updateDiceAnimation(true, 1, finalRoll, this.diceAnchorTile);
          this.beginDiceMovement();
        }
      } else if (this.turnPhase === 'moving' && this.hopSeq) {
        this.hopSeq.stepElapsed += sdt;
        if (this.hopSeq.stepElapsed >= this.hopSeq.stepDuration) {
          const landedIdx = this.hopSeq.steps[this.hopSeq.currentStepIdx];
          const p = this.getActivePlayer();
          if (p) {
            p.position = landedIdx;
          }
          if (!headlessSim) {
            audio.play('hop');
            this.onUiChange();
          }
          this.hopSeq.currentStepIdx += 1;
          this.hopSeq.stepElapsed = 0;

          if (this.hopSeq.currentStepIdx >= this.hopSeq.steps.length) {
            const done = this.hopSeq.onComplete;
            this.hopSeq = null;
            this.scene3d.syncTokens(this.players, this.activePlayerIndex);
            done();
          }
        }

        if (this.hopSeq) {
          this.syncHoppingVisual();
        }
      } else if (this.turnPhase === 'event_popup') {
        this.phaseTimer += sdt;
        if (this.phaseTimer >= 1.15) {
          this.advanceToNextTurn(false);
        }
      } else if (this.turnPhase === 'goal_celebration') {
        this.phaseTimer += sdt;
        if (this.phaseTimer >= 1.45) {
          if (this.finishedCount >= this.players.length) {
            this.screen = 'gameover';
            this.onUiChange();
          } else {
            this.advanceToNextTurn(false);
          }
        }
      }
    }

    if (!headlessSim) {
      this.updateSceneCamera(dt);
    }
  }

  getCameraFocusTarget(): THREE.Vector3 | null {
    if (this.hopSeq) {
      const p = this.getActivePlayer();
      const prevIdx =
        this.hopSeq.currentStepIdx === 0
          ? p?.position ?? 0
          : this.hopSeq.steps[this.hopSeq.currentStepIdx - 1];
      const nextIdx = this.hopSeq.steps[this.hopSeq.currentStepIdx];
      const t = Math.min(1, this.hopSeq.stepElapsed / this.hopSeq.stepDuration);
      const a = this.scene3d.getTileWorldPosition(prevIdx);
      const b = this.scene3d.getTileWorldPosition(nextIdx);
      return a.lerp(b, t);
    }
    const active = this.getActivePlayer();
    if (!active) return null;
    return this.scene3d.getTileWorldPosition(active.position);
  }

  private updateSceneCamera(dt: number): void {
    const isTitleOrbit = this.screen === 'title';
    const focus = this.getCameraFocusTarget();
    this.scene3d.updateCameraAndEffects(dt, focus, isTitleOrbit);
  }

  private beginDiceMovement(): void {
    const player = this.getActivePlayer();
    const roll = this.lastRoll || 1;
    if (!player) return;

    const goalIdx = this.settings.tileCount;
    const steps: number[] = [];
    let bounced = false;

    if (player.position + roll <= goalIdx) {
      for (let s = player.position + 1; s <= player.position + roll; s++) {
        steps.push(s);
      }
    } else if (!this.settings.exactGoal) {
      for (let s = player.position + 1; s <= goalIdx; s++) {
        steps.push(s);
      }
    } else {
      // Exact Goal ON -> hop up to Goal, then bounce back the overshoot!
      bounced = true;
      for (let s = player.position + 1; s <= goalIdx; s++) {
        steps.push(s);
      }
      const overshoot = player.position + roll - goalIdx;
      for (let b = 1; b <= overshoot; b++) {
        steps.push(Math.max(0, goalIdx - b));
      }
    }

    this.banner = {
      title: `サイコロの目：${roll}`,
      desc: bounced
        ? `ピッタリじゃない！ゴールで跳ね返って ${steps[steps.length - 1]}マス目へ`
        : `${roll}マス進む！`,
      tone: bounced ? 'bad' : 'neutral',
    };
    if (bounced) audio.play('bounce');

    this.turnPhase = 'moving';
    this.hopSeq = {
      steps,
      currentStepIdx: 0,
      stepElapsed: 0,
      stepDuration: 0.22,
      onComplete: () => this.resolveLandedTile(),
    };
    this.onUiChange();
  }

  private syncHoppingVisual(): void {
    const player = this.getActivePlayer();
    if (!player || !this.hopSeq) return;
    const prevIdx =
      this.hopSeq.currentStepIdx === 0
        ? player.position
        : this.hopSeq.steps[this.hopSeq.currentStepIdx - 1];
    const nextIdx = this.hopSeq.steps[this.hopSeq.currentStepIdx];
    const t = Math.min(1, this.hopSeq.stepElapsed / this.hopSeq.stepDuration);

    const a = this.tiles[prevIdx] || this.tiles[0];
    const b = this.tiles[nextIdx] || this.tiles[0];
    const x = THREE.MathUtils.lerp(a.x, b.x, t);
    const z = THREE.MathUtils.lerp(a.z, b.z, t);
    const baseY = THREE.MathUtils.lerp(a.y, b.y, t) + 0.11;
    const arcY = Math.sin(t * Math.PI) * 0.92;

    this.scene3d.syncTokens(this.players, this.activePlayerIndex, {
      playerIndex: player.index,
      x,
      y: baseY + arcY,
      z,
    });
  }

  private resolveLandedTile(): void {
    this.scene3d.updateDiceAnimation(false, 0, 1, 0);
    const player = this.getActivePlayer();
    if (!player) return;

    const goalIdx = this.settings.tileCount;
    if (player.position >= goalIdx) {
      this.handleGoalReached(player);
      return;
    }

    const tile = this.tiles[player.position];
    const ev = this.eventsById.get(tile?.eventId || 'normal') || this.eventsById.get('normal')!;

    if (ev.effectType === 'normal') {
      this.advanceToNextTurn(false);
      return;
    }

    // Prevent infinite ping-pong from chained move events
    if (
      this.chainEventDepth >= 2 &&
      (ev.effectType === 'move_forward' || ev.effectType === 'move_back' || ev.effectType === 'back_to_start')
    ) {
      this.advanceToNextTurn(false);
      return;
    }

    if (ev.effectType === 'move_forward') {
      this.chainEventDepth += 1;
      const target = this.settings.exactGoal
        ? player.position + ev.value <= goalIdx
          ? player.position + ev.value
          : Math.max(0, goalIdx - (player.position + ev.value - goalIdx))
        : Math.min(goalIdx, player.position + ev.value);

      const steps: number[] = [];
      if (target >= player.position) {
        for (let s = player.position + 1; s <= target; s++) steps.push(s);
      } else {
        for (let s = player.position + 1; s <= goalIdx; s++) steps.push(s);
        for (let s = goalIdx - 1; s >= target; s--) steps.push(s);
      }
      audio.play('good');
      this.banner = {
        title: ev.name,
        desc: ev.description || `${ev.value}マス進む！`,
        tone: 'good',
      };
      if (steps.length > 0) {
        this.turnPhase = 'moving';
        this.hopSeq = {
          steps,
          currentStepIdx: 0,
          stepElapsed: 0,
          stepDuration: 0.19,
          onComplete: () => this.resolveLandedTile(),
        };
      } else {
        this.turnPhase = 'event_popup';
        this.phaseTimer = 0;
      }
      this.onUiChange();
      return;
    }

    if (ev.effectType === 'move_back') {
      this.chainEventDepth += 1;
      const target = Math.max(0, player.position - ev.value);
      const steps: number[] = [];
      for (let s = player.position - 1; s >= target; s--) steps.push(s);
      audio.play('bad');
      this.banner = {
        title: ev.name,
        desc: ev.description || `${ev.value}マス戻る…`,
        tone: 'bad',
      };
      if (steps.length > 0) {
        this.turnPhase = 'moving';
        this.hopSeq = {
          steps,
          currentStepIdx: 0,
          stepElapsed: 0,
          stepDuration: 0.19,
          onComplete: () => this.resolveLandedTile(),
        };
      } else {
        this.turnPhase = 'event_popup';
        this.phaseTimer = 0;
      }
      this.onUiChange();
      return;
    }

    if (ev.effectType === 'back_to_start') {
      this.chainEventDepth += 1;
      const steps: number[] = [];
      for (let s = player.position - 1; s >= 0; s--) steps.push(s);
      audio.play('bad');
      this.banner = {
        title: ev.name,
        desc: ev.description || 'スタート地点へ戻される！',
        tone: 'bad',
      };
      if (steps.length > 0) {
        this.turnPhase = 'moving';
        this.hopSeq = {
          steps,
          currentStepIdx: 0,
          stepElapsed: 0,
          stepDuration: Math.max(0.08, Math.min(0.16, 1.4 / steps.length)),
          onComplete: () => {
            this.turnPhase = 'event_popup';
            this.phaseTimer = 0;
            this.onUiChange();
          },
        };
      } else {
        this.turnPhase = 'event_popup';
        this.phaseTimer = 0;
      }
      this.onUiChange();
      return;
    }

    if (ev.effectType === 'skip_turn') {
      player.skipNextTurn = true;
      audio.play('bad');
      this.banner = {
        title: ev.name,
        desc: ev.description || '次のターンは1回休み！',
        tone: 'bad',
      };
      this.turnPhase = 'event_popup';
      this.phaseTimer = 0;
      this.onUiChange();
      return;
    }

    if (ev.effectType === 'roll_again') {
      this.isBonusRollPending = true;
      audio.play('good');
      const rem = this.getRemainingCatchUpRolls(player);
      this.banner = {
        title: `🎲 ${ev.name}`,
        desc:
          rem > 0
            ? `${player.name} はボーナスでもう1回振れる！（追いつき残${rem}回も継続）`
            : `${player.name} は続けてもう1回サイコロを振れる！`,
        tone: 'good',
      };
      this.turnPhase = 'waiting_roll';
      this.phaseTimer = 0;
      this.onUiChange();
      return;
    }

    if (ev.effectType === 'points') {
      player.tileBonusPoints += ev.value;
      player.points = player.rankPoints + player.tileBonusPoints;
      const isGood = ev.value >= 0;
      audio.play(isGood ? 'good' : 'bad');
      this.banner = {
        title: ev.name,
        desc: `${player.name} のポイント ${isGood ? '+' : ''}${ev.value} pt！`,
        tone: isGood ? 'good' : 'bad',
      };
      this.turnPhase = 'event_popup';
      this.phaseTimer = 0;
      this.onUiChange();
      return;
    }

    // flavor (custom text-only event)
    audio.play('good');
    this.banner = {
      title: ev.name,
      desc: ev.description || 'イベント発生！',
      tone: 'neutral',
    };
    this.turnPhase = 'event_popup';
    this.phaseTimer = 0;
    this.onUiChange();
  }

  private handleGoalReached(player: PlayerRuntime): void {
    player.position = this.settings.tileCount;
    player.finished = true;
    this.catchUpBurstActive = false;
    this.isBonusRollPending = false;
    this.finishedCount += 1;
    player.rank = this.finishedCount;

    const total = this.players.length;
    const basePlacement = (total - player.rank + 1) * 100;
    const podiumBonus = player.rank === 1 ? 200 : player.rank === 2 ? 100 : player.rank === 3 ? 50 : 0;
    player.rankPoints = basePlacement + podiumBonus;
    player.points = player.rankPoints + player.tileBonusPoints;

    audio.play('goal');
    this.scene3d.spawnGoalConfetti(this.settings.tileCount);
    this.scene3d.syncTokens(this.players, this.activePlayerIndex);

    this.banner = {
      title: `🎉 ${player.name} が ${player.rank}位でゴール！`,
      desc: `順位ポイント +${player.rankPoints} pt（合計 ${player.points} pt）`,
      tone: 'goal',
    };
    this.turnPhase = 'goal_celebration';
    this.phaseTimer = 0;
    this.onUiChange();
  }

  private advanceToNextTurn(fromSkip: boolean): void {
    if (this.finishedCount >= this.players.length) {
      this.catchUpBurstActive = false;
      this.isBonusRollPending = false;
      this.inCatchUpTurn = false;
      this.screen = 'gameover';
      this.onUiChange();
      return;
    }

    // Keep current player if equalizeJoinRolls is ON and late joiner still needs catch-up rolls
    const current = this.getActivePlayer();
    if (current && !current.finished && current.isLateJoiner && this.settings.equalizeJoinRolls) {
      const remCatchUp = Math.max(0, this.getMaxOtherTurns(current.index) - current.turnsTaken);
      if (remCatchUp > 0) {
        this.inCatchUpTurn = true;
        this.turnPhase = 'waiting_roll';
        this.phaseTimer = 0;
        this.banner = {
          title: `⚡ 追いつきロール（あと ${remCatchUp} 回）`,
          desc: `${current.name} は他の参加者と同じ回数になるまで続けて振れます！`,
          tone: 'good',
        };
        this.scene3d.syncTokens(this.players, this.activePlayerIndex);
        this.onUiChange();
        return;
      }
      current.isLateJoiner = false;
    }

    this.catchUpBurstActive = false;
    this.isBonusRollPending = false;
    this.inCatchUpTurn = false;

    const total = this.players.length;
    let nextIdx = (this.activePlayerIndex + 1) % total;
    let safety = 0;

    while (safety < total * 2) {
      const candidate = this.players[nextIdx];
      if (!candidate.finished) {
        if (candidate.skipNextTurn) {
          candidate.skipNextTurn = false;
          // If everyone else is finished or only 1 unfinished player exists, skip resolves immediately
          const unfinishedCount = this.players.filter((p) => !p.finished).length;
          if (unfinishedCount > 1) {
            candidate.turnsTaken += 1;
            this.activePlayerIndex = nextIdx;
            this.turnCount += 1;
            this.banner = {
              title: `${candidate.name} は1回休み！`,
              desc: '次のプレイヤーへ進みます。',
              tone: 'bad',
            };
            this.turnPhase = 'event_popup';
            this.phaseTimer = 0.25;
            this.scene3d.syncTokens(this.players, this.activePlayerIndex);
            this.onUiChange();
            return;
          }
        }
        break;
      }
      nextIdx = (nextIdx + 1) % total;
      safety += 1;
    }

    this.activePlayerIndex = nextIdx;
    this.turnCount += 1;
    this.turnPhase = 'waiting_roll';
    this.phaseTimer = 0;

    const active = this.getActivePlayer();
    if (
      active &&
      active.isLateJoiner &&
      this.settings.equalizeJoinRolls &&
      this.getMaxOtherTurns(active.index) - active.turnsTaken >= 2
    ) {
      this.inCatchUpTurn = true;
    }

    if (active && !fromSkip) {
      const nextCatchUp = this.getRemainingCatchUpRolls(active);
      if (nextCatchUp > 0) {
        this.banner = {
          title: `${active.name} のターン！（追いつき残り ${nextCatchUp} 回）`,
          desc: `他の参加者と同じ回数になるまで連続でサイコロを振れます！`,
          tone: 'good',
        };
      } else {
        this.banner = {
          title: `${active.name} のターン！`,
          desc: `現在 ${active.position} / ${this.settings.tileCount} マス`,
          tone: 'neutral',
        };
      }
    }

    this.scene3d.syncTokens(this.players, this.activePlayerIndex);
    this.onUiChange();
  }

  private rebuildEventMap(): void {
    this.eventsById.clear();
    for (const ev of this.events) {
      this.eventsById.set(ev.id, ev);
    }
  }
}
