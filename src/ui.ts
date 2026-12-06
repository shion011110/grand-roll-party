import { audio } from './audio';
import {
  PRESET_AVATARS,
  TOKEN_COLORS,
  createPlayerConfig,
  generateRandomAssignments,
} from './constants';
import { saveCustomEvents, saveSettingsSnapshot } from './platform';
import { SugorokuScene3D } from './scene3d';
import { SugorokuEngine } from './sugorokuEngine';
import type {
  EventEffectType,
  GameSettings,
  MidGameJoinPositionMode,
  PlayerConfig,
  PlayerRuntime,
  TileEventDef,
} from './types';

type SetupTab = 'players' | 'board' | 'events';
type InGameModal = null | 'join' | 'settings';

export class SugorokuUI {
  private root: HTMLElement;
  private engine: SugorokuEngine;
  private scene3d: SugorokuScene3D;

  private activeTab: SetupTab = 'players';
  private selectedBrushId = 'fwd_2';
  private peekBoard = false;
  private showRankDrawer = window.innerWidth >= 960;

  // In-game modal & mid-game join draft state
  private inGameModal: InGameModal = null;
  private joinDraft: PlayerConfig | null = null;
  private joinPosMode: MidGameJoinPositionMode = 'start';
  private joinFormError = '';

  // Custom event form state
  private newEvName = '';
  private newEvDesc = '';
  private newEvType: EventEffectType = 'move_forward';
  private newEvValue = 2;
  private newEvColor = '#10B981';
  private newEvIcon = '★';
  private eventFormError = '';

  constructor(root: HTMLElement, engine: SugorokuEngine, scene3d: SugorokuScene3D) {
    this.root = root;
    this.engine = engine;
    this.scene3d = scene3d;
  }

  render(): void {
    const screen = this.engine.getScreen();
    if (screen === 'title') {
      this.inGameModal = null;
      this.scene3d.setOnTileClick(null);
      this.renderTitle();
    } else if (screen === 'setup') {
      this.inGameModal = null;
      this.renderSetup();
    } else if (screen === 'playing') {
      this.scene3d.setOnTileClick(null);
      this.renderPlaying();
    } else {
      this.inGameModal = null;
      this.scene3d.setOnTileClick(null);
      this.renderGameOver();
    }
  }

  private renderTitle(): void {
    const s = this.engine.getSettings();
    this.root.innerHTML = `
      <div class="title-overlay">
        <div class="title-crest">
          <div class="title-kicker">3D テーブルトップ双六</div>
          <h1 class="title-heading">グランドロール・パーティー！</h1>
          <p class="title-sub">
            立体ボードの上をコマが跳ねる！2〜100人対戦＆10〜100マスを自由にカスタマイズできるみんな的双六ゲーム
          </p>
          <div class="title-badges">
            <span class="badge-pill">👥 ${s.playerCount}人対戦</span>
            <span class="badge-pill">🗺️ ${s.tileCount}マス</span>
            <span class="badge-pill">🎯 ピッタリゴール: ${s.exactGoal ? 'ON' : 'OFF'}</span>
            <span class="badge-pill">🎲 途中参加回数合わせ: ${s.equalizeJoinRolls ? 'ON' : 'OFF'}</span>
            <span class="badge-pill">✨ カスタム項目対応</span>
          </div>
          <div class="title-actions">
            <button id="btn-title-start" class="btn btn-primary btn-lg" aria-label="Start">🎲 START｜ゲームスタート</button>
            <button id="btn-title-setup" class="btn btn-gold btn-lg">⚙️ 詳細設定（人数・マス・項目）</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-title-start')?.addEventListener('click', () => {
      audio.unlockAndStartBgm();
      audio.play('click');
      this.engine.startMatch();
    });
    this.root.querySelector('#btn-title-setup')?.addEventListener('click', () => {
      audio.unlockAndStartBgm();
      audio.play('click');
      this.peekBoard = false;
      this.engine.setScreen('setup');
    });
  }

  private renderSetup(): void {
    const settings = this.engine.getSettings();
    const invalidIndices = this.getInvalidPlayerIndices(settings);
    const hasInvalidNames = invalidIndices.length > 0;

    // Allow clicking 3D tiles directly during Manual board placement
    if (this.activeTab === 'board' && settings.placementMode === 'manual') {
      this.scene3d.setOnTileClick((tileIdx) => {
        if (tileIdx <= 0 || tileIdx >= settings.tileCount) return;
        settings.tileAssignments[tileIdx] = this.selectedBrushId;
        this.engine.updateSettings({ ...settings });
        audio.play('click');
      });
    } else {
      this.scene3d.setOnTileClick(null);
    }

    const shellClass = this.peekBoard ? 'setup-shell peek-board' : 'setup-shell';
    this.root.innerHTML = `
      <div class="${shellClass}">
        <div class="setup-header">
          <h2 class="setup-title">🎲 双六カスタマイズ設定</h2>
          <div class="setup-tabs">
            <button class="tab-btn ${this.activeTab === 'players' ? 'active' : ''}" data-tab="players">👥 参加者 (${settings.playerCount}人)</button>
            <button class="tab-btn ${this.activeTab === 'board' ? 'active' : ''}" data-tab="board">🗺️ マス・ルール (${settings.tileCount}マス)</button>
            <button class="tab-btn ${this.activeTab === 'events' ? 'active' : ''}" data-tab="events">✨ 項目作成</button>
            <button id="btn-toggle-peek" class="btn btn-sm">${this.peekBoard ? '全画面設定' : '3Dボードを見る'}</button>
          </div>
        </div>
        <div class="setup-body" id="setup-body"></div>
        <div class="setup-footer">
          <div>
            ${
              hasInvalidNames
                ? `<span id="setup-validation" class="validation-msg">⚠ 未入力の参加者名があります（名前は必須です：${invalidIndices.slice(0, 5).map((i) => `#${i + 1}`).join(', ')}${invalidIndices.length > 5 ? '…' : ''}）</span>`
                : `<span id="setup-validation" style="font-size:13px;font-weight:700;color:#197c69;">✓ 準備OK！（${settings.playerCount}人 / ${settings.tileCount}マス / ピッタリ:${settings.exactGoal ? 'ON' : 'OFF'} / 回数合わせ:${settings.equalizeJoinRolls ? 'ON' : 'OFF'}）</span>`
            }
          </div>
          <div class="row-wrap">
            <button id="btn-setup-back" class="btn">タイトルへ</button>
            <button id="btn-setup-launch" class="btn btn-primary" ${hasInvalidNames ? 'disabled' : ''}>🎲 この設定でスタート！</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.play('click');
        this.activeTab = (btn as HTMLElement).dataset.tab as SetupTab;
        this.renderSetup();
      });
    });

    this.root.querySelector('#btn-toggle-peek')?.addEventListener('click', () => {
      audio.play('click');
      this.peekBoard = !this.peekBoard;
      this.scene3d.setCameraMode('overview');
      this.renderSetup();
    });

    this.root.querySelector('#btn-setup-back')?.addEventListener('click', () => {
      audio.play('click');
      this.peekBoard = false;
      this.engine.setScreen('title');
    });

    this.root.querySelector('#btn-setup-launch')?.addEventListener('click', () => {
      const currentInvalid = this.getInvalidPlayerIndices(this.engine.getSettings());
      if (currentInvalid.length > 0) {
        this.activeTab = 'players';
        this.renderSetup();
        return;
      }
      audio.unlockAndStartBgm();
      audio.play('click');
      this.peekBoard = false;
      void saveSettingsSnapshot(this.engine.getSettings());
      this.engine.startMatch();
    });

    const body = this.root.querySelector('#setup-body') as HTMLElement;
    if (this.activeTab === 'players') {
      this.renderPlayersTab(body, settings);
    } else if (this.activeTab === 'board') {
      this.renderBoardTab(body, settings);
    } else {
      this.renderEventsTab(body, settings);
    }
  }

  private renderPlayersTab(container: HTMLElement, settings: GameSettings): void {
    const count = settings.playerCount;
    container.innerHTML = `
      <div class="section-card">
        <h3>対戦人数（2〜100人）</h3>
        <div class="row-wrap">
          <label class="field-label">人数:</label>
          <input id="input-player-count" class="input-box" type="number" min="2" max="100" value="${count}" style="width:86px;">
          <input id="range-player-count" type="range" min="2" max="100" value="${count}" style="flex:1;min-width:140px;">
          ${[2, 4, 8, 20, 50, 100]
            .map((n) => `<button class="btn btn-sm preset-count" data-count="${n}">${n}人</button>`)
            .join('')}
        </div>
        <div class="row-wrap" style="margin-top:10px;">
          <button id="btn-autofill-names" class="btn btn-sm btn-teal">空白の名前を自動入力</button>
          <button id="btn-clear-names" class="btn btn-sm">名前をクリア</button>
          <span style="font-size:12px;color:#6e5544;">※参加者の名前は必須です。画像はアップロードまたはアイコン選択ができます。</span>
        </div>
      </div>

      <div class="players-grid" id="players-grid"></div>
    `;

    const applyPlayerCount = (nextCount: number) => {
      const clamped = Math.max(2, Math.min(100, Math.round(nextCount || 2)));
      const players = [...settings.players];
      while (players.length < clamped) {
        players.push(createPlayerConfig(players.length));
      }
      settings.playerCount = clamped;
      settings.players = players.slice(0, clamped);
      this.engine.updateSettings({ ...settings });
    };

    const numInput = container.querySelector('#input-player-count') as HTMLInputElement;
    const rangeInput = container.querySelector('#range-player-count') as HTMLInputElement;
    numInput.addEventListener('change', () => applyPlayerCount(Number(numInput.value)));
    rangeInput.addEventListener('change', () => applyPlayerCount(Number(rangeInput.value)));
    rangeInput.addEventListener('input', () => {
      numInput.value = rangeInput.value;
    });

    container.querySelectorAll('.preset-count').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.play('click');
        applyPlayerCount(Number((btn as HTMLElement).dataset.count));
      });
    });

    container.querySelector('#btn-autofill-names')?.addEventListener('click', () => {
      audio.play('click');
      for (let i = 0; i < settings.playerCount; i++) {
        if (!settings.players[i].name.trim()) {
          settings.players[i].name = createPlayerConfig(i).name;
        }
      }
      this.engine.updateSettings({ ...settings });
    });

    container.querySelector('#btn-clear-names')?.addEventListener('click', () => {
      audio.play('click');
      for (let i = 0; i < settings.playerCount; i++) {
        settings.players[i].name = '';
      }
      this.engine.updateSettings({ ...settings });
    });

    const grid = container.querySelector('#players-grid') as HTMLElement;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < settings.playerCount; i++) {
      const p = settings.players[i];
      const isInvalid = !p.name.trim();
      const card = document.createElement('div');
      card.className = `player-edit-card ${isInvalid ? 'invalid' : ''}`;

      const avatarHtml = this.renderAvatarHtml(p, 44);
      card.innerHTML = `
        ${avatarHtml}
        <div class="player-edit-fields">
          <div class="row-wrap" style="gap:6px;">
            <span style="font-size:11px;font-weight:800;color:#6e5544;">#${i + 1}</span>
            <input class="input-box name-input ${isInvalid ? 'invalid' : ''}" type="text" maxlength="20" placeholder="名前（必須）" value="${this.escapeAttr(p.name)}" style="flex:1;min-width:100px;padding:5px 8px;font-size:13px;">
          </div>
          <div class="mini-tools">
            <button class="color-swatch" title="色を変更" style="background:${p.color};"></button>
            <button class="btn btn-sm btn-preset-icon" title="アイコンを変更" style="padding:3px 7px;font-size:11px;">アイコン</button>
            <label class="file-label" title="画像をアップロード">
              📷 画像
              <input type="file" accept="image/*">
            </label>
            ${p.avatarDataUrl ? '<button class="btn btn-sm btn-clear-img" style="padding:3px 6px;font-size:11px;">×</button>' : ''}
          </div>
        </div>
      `;

      const nameInput = card.querySelector('.name-input') as HTMLInputElement;
      nameInput.addEventListener('input', () => {
        p.name = nameInput.value;
        const empty = !p.name.trim();
        nameInput.classList.toggle('invalid', empty);
        card.classList.toggle('invalid', empty);
        this.refreshSetupValidationFooter();
      });

      card.querySelector('.color-swatch')?.addEventListener('click', () => {
        audio.play('click');
        const idx = TOKEN_COLORS.indexOf(p.color);
        p.color = TOKEN_COLORS[(idx + 1) % TOKEN_COLORS.length];
        this.engine.updateSettings({ ...settings });
      });

      card.querySelector('.btn-preset-icon')?.addEventListener('click', () => {
        audio.play('click');
        const idx = PRESET_AVATARS.findIndex((a) => a.id === p.avatarPreset);
        p.avatarPreset = PRESET_AVATARS[(idx + 1) % PRESET_AVATARS.length].id;
        p.avatarDataUrl = null;
        this.engine.updateSettings({ ...settings });
      });

      const fileInput = card.querySelector('input[type="file"]') as HTMLInputElement;
      fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const dataUrl = await this.resizeUploadedAvatar(file);
        if (dataUrl) {
          p.avatarDataUrl = dataUrl;
          this.engine.updateSettings({ ...settings });
        }
      });

      card.querySelector('.btn-clear-img')?.addEventListener('click', () => {
        audio.play('click');
        p.avatarDataUrl = null;
        this.engine.updateSettings({ ...settings });
      });

      frag.appendChild(card);
    }
    grid.appendChild(frag);
  }

  private renderBoardTab(container: HTMLElement, settings: GameSettings): void {
    const events = this.engine.getEvents();
    const eventsMap = this.engine.getEventsMap();

    container.innerHTML = `
      <div class="section-card">
        <h3>マス数とゴールルール</h3>
        <div class="row-wrap">
          <label class="field-label">マス数（10〜100）:</label>
          <input id="input-tile-count" class="input-box" type="number" min="10" max="100" value="${settings.tileCount}" style="width:82px;">
          <input id="range-tile-count" type="range" min="10" max="100" value="${settings.tileCount}" style="flex:1;min-width:140px;">
          ${[15, 30, 50, 100]
            .map((n) => `<button class="btn btn-sm preset-tiles" data-tiles="${n}">${n}マス</button>`)
            .join('')}
        </div>
        <div class="toggle-row" style="margin-top:8px;">
          <div>
            <div class="field-label">🎯 ピッタリゴール設定</div>
            <div style="font-size:12px;color:#6e5544;">
              ${
                settings.exactGoal
                  ? 'ON：サイコロの目がゴールにピッタリ一致しないとゴールにならず、余った数だけ戻ります。'
                  : 'OFF：ゴール以上の目が出ればそのままゴール扱いになります。'
              }
            </div>
          </div>
          <button id="btn-toggle-exact" class="btn switch-btn ${settings.exactGoal ? 'btn-teal' : ''}">
            ${settings.exactGoal ? 'ON（ピッタリ）' : 'OFF（通常）'}
          </button>
        </div>
        <div class="toggle-row" style="margin-top:4px;border-top:1px dashed #e6d1b1;padding-top:10px;">
          <div>
            <div class="field-label">🎲 途中参加時のダイス回数合わせ</div>
            <div style="font-size:12px;color:#6e5544;">
              ${
                settings.equalizeJoinRolls
                  ? 'ON：途中参加したプレイヤーも、他の参加者がすでに振った回数に追いつくまで連続でダイスを振れます。'
                  : 'OFF：途中参加したプレイヤーも、通常どおり1ターンにつき1回だけダイスを振ります。'
              }
            </div>
          </div>
          <button id="btn-toggle-equalize" class="btn switch-btn ${settings.equalizeJoinRolls ? 'btn-teal' : ''}">
            ${settings.equalizeJoinRolls ? 'ON（回数合わせ）' : 'OFF（1回ずつ）'}
          </button>
        </div>
      </div>

      <div class="section-card">
        <h3>マスの配置方法</h3>
        <div class="row-wrap" style="margin-bottom:10px;">
          <button id="btn-mode-random" class="btn btn-sm ${settings.placementMode === 'random' ? 'btn-gold' : ''}">🎲 ランダム配置</button>
          <button id="btn-mode-manual" class="btn btn-sm ${settings.placementMode === 'manual' ? 'btn-gold' : ''}">✏️ 手動配置（マス選択）</button>
        </div>
        <div id="placement-panel"></div>
      </div>
    `;

    const applyTileCount = (nextTiles: number) => {
      const clamped = Math.max(10, Math.min(100, Math.round(nextTiles || 30)));
      settings.tileCount = clamped;
      if (settings.placementMode === 'random') {
        settings.tileAssignments = generateRandomAssignments(
          clamped,
          settings.enabledEventIds,
          settings.randomEventRatio
        );
      }
      this.engine.updateSettings({ ...settings });
    };

    const tileNum = container.querySelector('#input-tile-count') as HTMLInputElement;
    const tileRange = container.querySelector('#range-tile-count') as HTMLInputElement;
    tileNum.addEventListener('change', () => applyTileCount(Number(tileNum.value)));
    tileRange.addEventListener('change', () => applyTileCount(Number(tileRange.value)));
    tileRange.addEventListener('input', () => {
      tileNum.value = tileRange.value;
    });

    container.querySelectorAll('.preset-tiles').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.play('click');
        applyTileCount(Number((btn as HTMLElement).dataset.tiles));
      });
    });

    container.querySelector('#btn-toggle-exact')?.addEventListener('click', () => {
      audio.play('click');
      settings.exactGoal = !settings.exactGoal;
      this.engine.updateSettings({ ...settings });
    });

    container.querySelector('#btn-toggle-equalize')?.addEventListener('click', () => {
      audio.play('click');
      settings.equalizeJoinRolls = !settings.equalizeJoinRolls;
      this.engine.updateSettings({ ...settings });
    });

    container.querySelector('#btn-mode-random')?.addEventListener('click', () => {
      audio.play('click');
      settings.placementMode = 'random';
      this.engine.updateSettings({ ...settings });
    });

    container.querySelector('#btn-mode-manual')?.addEventListener('click', () => {
      audio.play('click');
      settings.placementMode = 'manual';
      this.engine.updateSettings({ ...settings });
    });

    const panel = container.querySelector('#placement-panel') as HTMLElement;
    if (settings.placementMode === 'random') {
      const pct = Math.round(settings.randomEventRatio * 100);
      panel.innerHTML = `
        <div class="row-wrap" style="margin-bottom:10px;">
          <label class="field-label">イベントマス割合 (${pct}%):</label>
          <input id="range-ev-ratio" type="range" min="10" max="90" step="5" value="${pct}" style="flex:1;min-width:130px;">
          <button id="btn-reroll-board" class="btn btn-sm btn-teal">🔄 ランダム再配置</button>
        </div>
        <div style="font-size:12px;font-weight:700;color:#6e5544;margin-bottom:6px;">ランダム候補に含める項目（クリックでON/OFF）:</div>
        <div class="event-chips">
          ${events
            .filter((e) => e.id !== 'normal')
            .map((e) => {
              const on = settings.enabledEventIds.includes(e.id);
              return `<button class="event-chip ${on ? 'selected' : ''}" data-eid="${e.id}">
                <span style="display:inline-block;width:12px;height:12px;border-radius:4px;background:${e.color};border:1px solid #4a2d1a;"></span>
                ${this.escapeHtml(e.name)}
              </button>`;
            })
            .join('')}
        </div>
      `;

      const ratioSlider = panel.querySelector('#range-ev-ratio') as HTMLInputElement;
      ratioSlider.addEventListener('change', () => {
        settings.randomEventRatio = Number(ratioSlider.value) / 100;
        settings.tileAssignments = generateRandomAssignments(
          settings.tileCount,
          settings.enabledEventIds,
          settings.randomEventRatio
        );
        this.engine.updateSettings({ ...settings });
      });

      panel.querySelector('#btn-reroll-board')?.addEventListener('click', () => {
        audio.play('click');
        settings.tileAssignments = generateRandomAssignments(
          settings.tileCount,
          settings.enabledEventIds,
          settings.randomEventRatio
        );
        this.engine.updateSettings({ ...settings });
      });

      panel.querySelectorAll('.event-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          audio.play('click');
          const eid = (chip as HTMLElement).dataset.eid!;
          if (settings.enabledEventIds.includes(eid)) {
            settings.enabledEventIds = settings.enabledEventIds.filter((id) => id !== eid);
          } else {
            settings.enabledEventIds.push(eid);
          }
          settings.tileAssignments = generateRandomAssignments(
            settings.tileCount,
            settings.enabledEventIds,
            settings.randomEventRatio
          );
          this.engine.updateSettings({ ...settings });
        });
      });
    } else {
      panel.innerHTML = `
        <div class="row-wrap" style="justify-content:space-between;margin-bottom:8px;">
          <span style="font-size:12px;font-weight:700;color:#6e5544;">1) 配置したい項目を選んで、下のマス（または3Dボード上のマス）をクリック！</span>
          <div class="row-wrap">
            <button id="btn-manual-clear" class="btn btn-sm">すべて通常に戻す</button>
            <button id="btn-manual-fill" class="btn btn-sm btn-teal">ランダムで一括配置</button>
          </div>
        </div>
        <div class="event-chips" style="margin-bottom:10px;">
          ${events
            .map(
              (e) => `<button class="event-chip brush-chip ${this.selectedBrushId === e.id ? 'selected' : ''}" data-eid="${e.id}">
                <span style="display:inline-block;width:12px;height:12px;border-radius:4px;background:${e.color};border:1px solid #4a2d1a;"></span>
                ${this.escapeHtml(e.name)}
              </button>`
            )
            .join('')}
        </div>
        <div class="tile-editor-grid">
          ${Array.from({ length: settings.tileCount - 1 }, (_, k) => {
            const idx = k + 1;
            const evId = settings.tileAssignments[idx] || 'normal';
            const ev = eventsMap.get(evId) || eventsMap.get('normal')!;
            return `<button class="tile-cell-btn" data-tidx="${idx}" style="--tile-accent:${ev.color};">
              <div class="tile-cell-num">${idx}マス目</div>
              <div class="tile-cell-name">${this.escapeHtml(ev.name)}</div>
            </button>`;
          }).join('')}
        </div>
      `;

      panel.querySelectorAll('.brush-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.play('click');
          this.selectedBrushId = (btn as HTMLElement).dataset.eid!;
          this.renderSetup();
        });
      });

      panel.querySelectorAll('.tile-cell-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.play('click');
          const idx = Number((btn as HTMLElement).dataset.tidx);
          settings.tileAssignments[idx] = this.selectedBrushId;
          this.engine.updateSettings({ ...settings });
        });
      });

      panel.querySelector('#btn-manual-clear')?.addEventListener('click', () => {
        audio.play('click');
        settings.tileAssignments = {};
        this.engine.updateSettings({ ...settings });
      });

      panel.querySelector('#btn-manual-fill')?.addEventListener('click', () => {
        audio.play('click');
        settings.tileAssignments = generateRandomAssignments(
          settings.tileCount,
          settings.enabledEventIds,
          settings.randomEventRatio
        );
        this.engine.updateSettings({ ...settings });
      });
    }
  }

  private renderEventsTab(container: HTMLElement, _settings: GameSettings): void {
    const events = this.engine.getEvents();
    const needsValue = ['move_forward', 'move_back', 'points'].includes(this.newEvType);

    container.innerHTML = `
      <div class="section-card">
        <h3>新しい双六の項目を作成</h3>
        <div class="row-wrap" style="margin-bottom:8px;">
          <input id="ev-name" class="input-box" type="text" maxlength="16" placeholder="項目名（例：ワープ！4マス進む）" value="${this.escapeAttr(this.newEvName)}" style="flex:1;min-width:190px;">
          <select id="ev-type" class="select-box">
            <option value="move_forward" ${this.newEvType === 'move_forward' ? 'selected' : ''}>〇マス進む</option>
            <option value="move_back" ${this.newEvType === 'move_back' ? 'selected' : ''}>〇マス戻る</option>
            <option value="skip_turn" ${this.newEvType === 'skip_turn' ? 'selected' : ''}>1回休み</option>
            <option value="roll_again" ${this.newEvType === 'roll_again' ? 'selected' : ''}>もう1回サイコロ</option>
            <option value="points" ${this.newEvType === 'points' ? 'selected' : ''}>ポイント増減（+/-）</option>
            <option value="back_to_start" ${this.newEvType === 'back_to_start' ? 'selected' : ''}>スタートに戻る</option>
            <option value="flavor" ${this.newEvType === 'flavor' ? 'selected' : ''}>フリーイベント（メッセージのみ）</option>
          </select>
          ${
            needsValue
              ? `<input id="ev-value" class="input-box" type="number" min="${this.newEvType === 'points' ? -1000 : 1}" max="${this.newEvType === 'points' ? 1000 : 20}" value="${this.newEvValue}" style="width:90px;" title="数値">`
              : ''
          }
          <input id="ev-icon" class="input-box" type="text" maxlength="2" value="${this.escapeAttr(this.newEvIcon)}" style="width:52px;text-align:center;" title="マス表示文字">
          <input id="ev-color" type="color" value="${this.newEvColor}" style="width:40px;height:36px;border:2px solid #4a2d1a;border-radius:8px;cursor:pointer;">
        </div>
        <div class="row-wrap">
          <input id="ev-desc" class="input-box" type="text" maxlength="50" placeholder="イベント発生時のメッセージ（任意）" value="${this.escapeAttr(this.newEvDesc)}" style="flex:1;min-width:220px;">
          <button id="btn-add-event" class="btn btn-teal">＋ 項目を追加</button>
        </div>
        ${this.eventFormError ? `<div class="validation-msg" style="margin-top:6px;">${this.escapeHtml(this.eventFormError)}</div>` : ''}
      </div>

      <div class="section-card">
        <h3>登録済みの双六項目一覧（${events.length}件）</h3>
        <div class="players-grid">
          ${events
            .map(
              (e) => `<div class="player-edit-card event-list-card" style="--ev-accent:${e.color};">
                <div style="width:34px;height:34px;border-radius:10px;background:${e.color};color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;text-shadow:0 1px 2px rgba(0,0,0,0.4);border:1.5px solid rgba(74,45,26,0.28);">
                  ${this.escapeHtml(e.icon)}
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:13px;font-weight:800;">${this.escapeHtml(e.name)}</div>
                  <div style="font-size:11px;color:#6e5544;">${this.escapeHtml(e.description)}</div>
                </div>
                ${
                  !e.isBuiltin
                    ? `<button class="btn btn-sm btn-del-ev" data-del-id="${e.id}" style="padding:4px 8px;">削除</button>`
                    : '<span style="font-size:10px;font-weight:700;color:#6e5544;">標準</span>'
                }
              </div>`
            )
            .join('')}
        </div>
      </div>
    `;

    const nameEl = container.querySelector('#ev-name') as HTMLInputElement;
    const descEl = container.querySelector('#ev-desc') as HTMLInputElement;
    const typeEl = container.querySelector('#ev-type') as HTMLSelectElement;
    const valEl = container.querySelector('#ev-value') as HTMLInputElement | null;
    const iconEl = container.querySelector('#ev-icon') as HTMLInputElement;
    const colorEl = container.querySelector('#ev-color') as HTMLInputElement;

    nameEl.addEventListener('input', () => {
      this.newEvName = nameEl.value;
    });
    descEl.addEventListener('input', () => {
      this.newEvDesc = descEl.value;
    });
    typeEl.addEventListener('change', () => {
      this.newEvType = typeEl.value as EventEffectType;
      this.newEvValue = this.newEvType === 'points' ? 200 : 2;
      this.renderSetup();
    });
    valEl?.addEventListener('input', () => {
      this.newEvValue = Number(valEl.value) || 0;
    });
    iconEl.addEventListener('input', () => {
      this.newEvIcon = iconEl.value;
    });
    colorEl.addEventListener('input', () => {
      this.newEvColor = colorEl.value;
    });

    container.querySelector('#btn-add-event')?.addEventListener('click', () => {
      const trimmed = this.newEvName.trim();
      if (!trimmed) {
        this.eventFormError = '項目名を入力してください。';
        this.renderSetup();
        return;
      }
      this.eventFormError = '';
      const newEv: TileEventDef = {
        id: `custom_${Date.now().toString(36)}`,
        name: trimmed,
        description: this.newEvDesc.trim() || `${trimmed} が発動！`,
        effectType: this.newEvType,
        value: this.newEvValue,
        color: this.newEvColor,
        icon: this.newEvIcon.trim() || '★',
        isBuiltin: false,
      };
      this.newEvName = '';
      this.newEvDesc = '';
      audio.play('good');
      this.engine.addCustomEvent(newEv);
      void saveCustomEvents(this.engine.getEvents());
    });

    container.querySelectorAll('.btn-del-ev').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.play('click');
        const id = (btn as HTMLElement).dataset.delId!;
        this.engine.removeCustomEvent(id);
        void saveCustomEvents(this.engine.getEvents());
      });
    });
  }

  private openInGameModal(modal: 'join' | 'settings'): void {
    if (modal === 'join') {
      const nextIdx = this.engine.getPlayers().length;
      if (!this.joinDraft) {
        this.joinDraft = createPlayerConfig(nextIdx);
      }
      this.joinFormError = '';
    }
    this.inGameModal = modal;
    this.engine.pause();
    this.renderPlaying();
  }

  private closeInGameModal(): void {
    this.inGameModal = null;
    this.joinFormError = '';
    this.engine.resume();
    this.renderPlaying();
  }

  private renderPlaying(): void {
    const active = this.engine.getActivePlayer();
    const settings = this.engine.getSettings();
    const players = this.engine.getPlayers();
    const phase = this.engine.getTurnPhase();
    const banner = this.engine.getBanner();
    const autoMode = this.engine.getAutoRollMode();
    const camMode = this.scene3d.getCameraMode();
    const lastRoll = this.engine.getLastRoll();
    const finishedCount = this.engine.getFinishedCount();
    const remCatchUp = this.engine.getRemainingCatchUpRolls(active);
    const isBurst = this.engine.isCatchUpBurstActive();

    const sortedPlayers = [...players].sort((a, b) => {
      if (a.finished && b.finished) return (a.rank || 999) - (b.rank || 999);
      if (a.finished) return -1;
      if (b.finished) return 1;
      if (b.position !== a.position) return b.position - a.position;
      return a.index - b.index;
    });

    const canRoll = phase === 'waiting_roll' && !this.inGameModal && !isBurst;
    const autoLabel = autoMode === 'off' ? 'オート: OFF' : autoMode === 'normal' ? 'オート: 通常' : 'オート: 高速';

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="active-player-card interactive">
          ${active ? this.renderAvatarHtml(active, 46) : ''}
          <div class="player-meta">
            <div class="player-turn-label">ターン ${this.engine.getTurnCount()} ・ ゴール済 ${finishedCount}/${players.length}人</div>
            <div class="player-name-row">${active ? this.escapeHtml(active.name) : ''}</div>
            <div class="player-stats-row">
              <span>📍 ${active?.position ?? 0} / ${settings.tileCount}マス</span>
              <span>⭐ ${active?.points ?? 0} pt</span>
              <span>🎯 ピッタリ:${settings.exactGoal ? 'ON' : 'OFF'}</span>
              ${remCatchUp > 0 ? `<span class="catchup-pill">⚡ 追いつき残${remCatchUp}回</span>` : ''}
            </div>
          </div>
        </div>

        <div class="hud-controls interactive">
          <button id="btn-cam-mode" class="btn btn-sm">${camMode === 'follow' ? '🎥 視点: 追従' : '🗺️ 視点: 全体'}</button>
          <button id="btn-auto-roll" class="btn btn-sm ${autoMode !== 'off' ? 'btn-teal' : ''}">⚡ ${autoLabel}</button>
          <button id="btn-mute" class="btn btn-sm">${audio.isMuted() ? '🔇 消音' : '🔊 音あり'}</button>
          <button id="btn-toggle-ranks" class="btn btn-sm">${this.showRankDrawer ? '順位表を閉じる' : '🏆 順位表'}</button>
          <button id="btn-midgame-join" class="btn btn-sm btn-teal" ${players.length >= 100 ? 'disabled' : ''}>➕ 途中参加</button>
          <button id="btn-open-setup" class="btn btn-sm">⚙️ 設定</button>
        </div>
      </div>

      ${
        banner
          ? `<div class="hud-banner-wrap">
              <div class="event-banner ${banner.tone}">
                <div class="event-banner-title">${this.escapeHtml(banner.title)}</div>
                <div class="event-banner-desc">${this.escapeHtml(banner.desc)}</div>
              </div>
            </div>`
          : ''
      }

      <div class="hud-middle">
        ${
          this.showRankDrawer
            ? `<div class="rank-drawer interactive">
                <div class="rank-drawer-head">
                  <span>🏆 順位・進行状況</span>
                  <span style="font-size:11px;color:#6e5544;">${players.length}人</span>
                </div>
                <div class="rank-list">
                  ${sortedPlayers
                    .map((p) => {
                      const isCur = active && p.index === active.index;
                      const pCatchUp = this.engine.getRemainingCatchUpRolls(p);
                      return `<div class="rank-item ${isCur ? 'active' : ''} ${p.finished ? 'finished' : ''}">
                        <span class="rank-dot" style="background:${p.color};"></span>
                        <span class="rank-name">${p.finished ? `${p.rank}位 ` : ''}${this.escapeHtml(p.name)}</span>
                        ${pCatchUp > 0 ? `<span style="font-size:10px;font-weight:800;color:#197c69;">追${pCatchUp}</span>` : ''}
                        <span class="rank-pos">${p.finished ? `${p.points}pt` : `${p.position}マス`}</span>
                      </div>`;
                    })
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </div>

      <div class="hud-bottom">
        <div class="roll-dock interactive">
          <div class="dice-readout ${phase === 'rolling_dice' ? 'rolling' : ''}">
            <span>出目</span>
            <strong>${phase === 'rolling_dice' ? '?' : (lastRoll ?? '-')}</strong>
          </div>
          <button id="btn-roll-dice" class="btn btn-primary btn-lg" ${canRoll ? '' : 'disabled'}>
            ${
              isBurst
                ? '⚡ 連続ロール中…'
                : phase === 'rolling_dice'
                  ? '🎲 サイコロ回転中…'
                  : remCatchUp > 0
                    ? `🎲 サイコロを振る（残${remCatchUp}回）`
                    : '🎲 サイコロを振る'
            }
          </button>
          ${
            remCatchUp > 1 && canRoll
              ? `<button id="btn-catchup-burst" class="btn btn-teal btn-lg">⏩ 連続で追いつく (${remCatchUp}回)</button>`
              : ''
          }
          ${
            finishedCount > 0
              ? '<button id="btn-finish-early" class="btn btn-gold">🏆 結果を見る</button>'
              : ''
          }
        </div>
      </div>

      ${this.inGameModal === 'join' ? this.renderMidGameJoinModalHtml() : ''}
      ${this.inGameModal === 'settings' ? this.renderInGameSettingsModalHtml() : ''}
    `;

    this.root.querySelector('#btn-roll-dice')?.addEventListener('click', () => {
      audio.unlockAndStartBgm();
      this.engine.rollDice();
    });
    this.root.querySelector('#btn-catchup-burst')?.addEventListener('click', () => {
      audio.unlockAndStartBgm();
      this.engine.startCatchUpBurst();
    });
    this.root.querySelector('#btn-cam-mode')?.addEventListener('click', () => {
      audio.play('click');
      const next = this.scene3d.getCameraMode() === 'follow' ? 'overview' : 'follow';
      this.scene3d.setCameraMode(next);
      this.renderPlaying();
    });
    this.root.querySelector('#btn-auto-roll')?.addEventListener('click', () => {
      audio.unlockAndStartBgm();
      audio.play('click');
      this.engine.cycleAutoRollMode();
    });
    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      audio.unlockAndStartBgm();
      audio.toggleMute();
      this.renderPlaying();
    });
    this.root.querySelector('#btn-toggle-ranks')?.addEventListener('click', () => {
      audio.play('click');
      this.showRankDrawer = !this.showRankDrawer;
      this.renderPlaying();
    });
    this.root.querySelector('#btn-midgame-join')?.addEventListener('click', () => {
      audio.play('click');
      this.openInGameModal('join');
    });
    this.root.querySelector('#btn-open-setup')?.addEventListener('click', () => {
      audio.play('click');
      this.openInGameModal('settings');
    });
    this.root.querySelector('#btn-finish-early')?.addEventListener('click', () => {
      audio.play('click');
      this.engine.finishEarlyAndShowResults();
    });

    if (this.inGameModal === 'join') {
      this.bindMidGameJoinModal();
    } else if (this.inGameModal === 'settings') {
      this.bindInGameSettingsModal();
    }
  }

  private renderMidGameJoinModalHtml(): string {
    const players = this.engine.getPlayers();
    const settings = this.engine.getSettings();
    const draft = this.joinDraft || createPlayerConfig(players.length);
    const suggested = this.engine.getSuggestedJoinPositions();
    const maxTurns = this.engine.getMaxCurrentTurns();

    return `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-shell">
          <div class="modal-header">
            <h3 class="modal-title">➕ 途中参加（プレイヤー追加）</h3>
            <button id="btn-modal-close" class="btn btn-sm">✕ 閉じる</button>
          </div>
          <div class="modal-body">
            <div class="section-card">
              <h3>1. 参加者のプロフィール</h3>
              <div class="player-edit-card" style="margin-top:0;">
                ${this.renderAvatarHtml(draft, 48)}
                <div class="player-edit-fields">
                  <div class="row-wrap" style="gap:6px;">
                    <span style="font-size:11px;font-weight:800;color:#6e5544;">#${players.length + 1}</span>
                    <input id="join-name-input" class="input-box ${this.joinFormError ? 'invalid' : ''}" type="text" maxlength="20" placeholder="名前（必須）" value="${this.escapeAttr(draft.name)}" style="flex:1;min-width:120px;padding:6px 9px;font-size:13px;">
                  </div>
                  <div class="mini-tools">
                    <button id="join-color-btn" class="color-swatch" title="色を変更" style="background:${draft.color};"></button>
                    <button id="join-icon-btn" class="btn btn-sm" style="padding:3px 7px;font-size:11px;">アイコン変更</button>
                    <label class="file-label" title="画像をアップロード">
                      📷 画像
                      <input id="join-file-input" type="file" accept="image/*">
                    </label>
                    ${draft.avatarDataUrl ? '<button id="join-clear-img" class="btn btn-sm" style="padding:3px 6px;font-size:11px;">×</button>' : ''}
                  </div>
                </div>
              </div>
              ${this.joinFormError ? `<div class="validation-msg" style="margin-top:6px;">${this.escapeHtml(this.joinFormError)}</div>` : ''}
            </div>

            <div class="section-card">
              <h3>2. 開始位置を選択</h3>
              <div class="choice-grid">
                <button class="choice-card join-pos-choice ${this.joinPosMode === 'start' ? 'selected' : ''}" data-mode="start">
                  <div class="choice-card-title">🏁 最初から（0マス目）</div>
                  <div class="choice-card-sub">スタート地点から出発します</div>
                </button>
                <button class="choice-card join-pos-choice ${this.joinPosMode === 'tail' ? 'selected' : ''}" data-mode="tail">
                  <div class="choice-card-title">🐢 最後尾に合わせる（${suggested.tail}マス目）</div>
                  <div class="choice-card-sub">未ゴール中の最後尾から合流します</div>
                </button>
                <button class="choice-card join-pos-choice ${this.joinPosMode === 'average' ? 'selected' : ''}" data-mode="average">
                  <div class="choice-card-title">📊 平均位置に合わせる（${suggested.average}マス目）</div>
                  <div class="choice-card-sub">現在の平均進行マスから合流します</div>
                </button>
              </div>
            </div>

            <div class="section-card" style="margin-bottom:0;">
              <h3>3. 途中参加時のダイス回数合わせ</h3>
              <div class="toggle-row" style="padding:4px 0;">
                <div>
                  <div class="field-label">🎲 他の参加者と同じ回数だけ振れるようにする</div>
                  <div style="font-size:12px;color:#6e5544;">
                    ${
                      settings.equalizeJoinRolls
                        ? maxTurns > 0
                          ? `ON：他の人の進行に合わせて、自分の番に最大 ${maxTurns} 回分まで連続でダイスを振れます。`
                          : 'ON：まだ誰も振っていないため、通常どおり1回からスタートします。'
                        : 'OFF：途中参加した人も、通常どおり1ターン1回ずつ振ります。'
                    }
                  </div>
                </div>
                <button id="join-toggle-equalize" class="btn switch-btn ${settings.equalizeJoinRolls ? 'btn-teal' : ''}">
                  ${settings.equalizeJoinRolls ? 'ON（回数合わせ）' : 'OFF（1回ずつ）'}
                </button>
              </div>
              ${
                this.joinPosMode !== 'start' && settings.equalizeJoinRolls && maxTurns > 0
                  ? '<div style="margin-top:6px;font-size:11px;font-weight:700;color:#b45309;">※途中位置からの合流と回数合わせを同時にONにすると有利になりやすいため、必要に応じてOFFにできます。</div>'
                  : ''
              }
            </div>
          </div>
          <div class="modal-footer">
            <button id="btn-join-cancel" class="btn">キャンセル</button>
            <button id="btn-join-confirm" class="btn btn-primary" ${players.length >= 100 ? 'disabled' : ''}>➕ この設定で途中参加する！</button>
          </div>
        </div>
      </div>
    `;
  }

  private bindMidGameJoinModal(): void {
    const draft = this.joinDraft || createPlayerConfig(this.engine.getPlayers().length);
    this.joinDraft = draft;

    this.root.querySelector('#modal-backdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'modal-backdrop') {
        audio.play('click');
        this.closeInGameModal();
      }
    });
    this.root.querySelector('#btn-modal-close')?.addEventListener('click', () => {
      audio.play('click');
      this.closeInGameModal();
    });
    this.root.querySelector('#btn-join-cancel')?.addEventListener('click', () => {
      audio.play('click');
      this.closeInGameModal();
    });

    const nameInput = this.root.querySelector('#join-name-input') as HTMLInputElement | null;
    nameInput?.addEventListener('input', () => {
      draft.name = nameInput.value;
      const empty = !draft.name.trim();
      nameInput.classList.toggle('invalid', empty);
      this.joinFormError = empty ? '参加者の名前を入力してください。' : '';
    });

    this.root.querySelector('#join-color-btn')?.addEventListener('click', () => {
      audio.play('click');
      const idx = TOKEN_COLORS.indexOf(draft.color);
      draft.color = TOKEN_COLORS[(idx + 1) % TOKEN_COLORS.length];
      this.renderPlaying();
    });

    this.root.querySelector('#join-icon-btn')?.addEventListener('click', () => {
      audio.play('click');
      const idx = PRESET_AVATARS.findIndex((a) => a.id === draft.avatarPreset);
      draft.avatarPreset = PRESET_AVATARS[(idx + 1) % PRESET_AVATARS.length].id;
      draft.avatarDataUrl = null;
      this.renderPlaying();
    });

    const fileInput = this.root.querySelector('#join-file-input') as HTMLInputElement | null;
    fileInput?.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const dataUrl = await this.resizeUploadedAvatar(file);
      if (dataUrl) {
        draft.avatarDataUrl = dataUrl;
        this.renderPlaying();
      }
    });

    this.root.querySelector('#join-clear-img')?.addEventListener('click', () => {
      audio.play('click');
      draft.avatarDataUrl = null;
      this.renderPlaying();
    });

    this.root.querySelectorAll('.join-pos-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.play('click');
        this.joinPosMode = (btn as HTMLElement).dataset.mode as MidGameJoinPositionMode;
        this.renderPlaying();
      });
    });

    this.root.querySelector('#join-toggle-equalize')?.addEventListener('click', () => {
      audio.play('click');
      const cur = this.engine.getSettings().equalizeJoinRolls;
      this.engine.setEqualizeJoinRolls(!cur);
    });

    this.root.querySelector('#btn-join-confirm')?.addEventListener('click', () => {
      if (!draft.name.trim()) {
        this.joinFormError = '参加者の名前を入力してください。';
        this.renderPlaying();
        return;
      }
      audio.play('good');
      const added = this.engine.addMidGamePlayer({ ...draft }, this.joinPosMode);
      if (added) {
        this.joinDraft = null;
        this.joinFormError = '';
        this.closeInGameModal();
      }
    });
  }

  private renderInGameSettingsModalHtml(): string {
    const settings = this.engine.getSettings();
    const players = this.engine.getPlayers();
    return `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-shell">
          <div class="modal-header">
            <h3 class="modal-title">⚙️ ゲーム内設定</h3>
            <button id="btn-modal-close" class="btn btn-sm">✕ 閉じる</button>
          </div>
          <div class="modal-body">
            <div class="section-card">
              <h3>進行中ゲームのルール設定</h3>
              <div class="toggle-row">
                <div>
                  <div class="field-label">🎲 途中参加時のダイス回数合わせ</div>
                  <div style="font-size:12px;color:#6e5544;">
                    ${
                      settings.equalizeJoinRolls
                        ? 'ON：途中参加した人は他の参加者と同じ回数まで連続で振れます。'
                        : 'OFF：途中参加した人も通常どおり1ターン1回ずつ振ります。'
                    }
                  </div>
                </div>
                <button id="ingame-toggle-equalize" class="btn switch-btn ${settings.equalizeJoinRolls ? 'btn-teal' : ''}">
                  ${settings.equalizeJoinRolls ? 'ON（回数合わせ）' : 'OFF（1回ずつ）'}
                </button>
              </div>
              <div class="toggle-row" style="border-top:1px dashed #e6d1b1;padding-top:10px;">
                <div>
                  <div class="field-label">🎯 ピッタリゴール設定</div>
                  <div style="font-size:12px;color:#6e5544;">
                    ${
                      settings.exactGoal
                        ? 'ON：ゴールにピッタリ止まらないと余った数だけ戻ります。'
                        : 'OFF：ゴール以上の目が出ればそのままゴールになります。'
                    }
                  </div>
                </div>
                <button id="ingame-toggle-exact" class="btn switch-btn ${settings.exactGoal ? 'btn-teal' : ''}">
                  ${settings.exactGoal ? 'ON（ピッタリ）' : 'OFF（通常）'}
                </button>
              </div>
            </div>

            <div class="section-card" style="margin-bottom:0;">
              <h3>途中参加・ゲーム管理</h3>
              <div style="font-size:12px;color:#6e5544;margin-bottom:10px;">
                現在 ${players.length}人 / ${settings.tileCount}マス ・ ターン ${this.engine.getTurnCount()}
              </div>
              <div class="row-wrap">
                <button id="btn-settings-open-join" class="btn btn-teal" ${players.length >= 100 ? 'disabled' : ''}>➕ 途中参加（プレイヤー追加）</button>
                <button id="btn-settings-full-setup" class="btn btn-gold">🔧 詳細設定へ（最初からやり直す）</button>
                <button id="btn-settings-title" class="btn">🏠 タイトルへ戻る</button>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button id="btn-settings-resume" class="btn btn-primary">🎲 ゲームに戻る</button>
          </div>
        </div>
      </div>
    `;
  }

  private bindInGameSettingsModal(): void {
    this.root.querySelector('#modal-backdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'modal-backdrop') {
        audio.play('click');
        this.closeInGameModal();
      }
    });
    this.root.querySelector('#btn-modal-close')?.addEventListener('click', () => {
      audio.play('click');
      this.closeInGameModal();
    });
    this.root.querySelector('#btn-settings-resume')?.addEventListener('click', () => {
      audio.play('click');
      this.closeInGameModal();
    });
    this.root.querySelector('#ingame-toggle-equalize')?.addEventListener('click', () => {
      audio.play('click');
      const cur = this.engine.getSettings().equalizeJoinRolls;
      this.engine.setEqualizeJoinRolls(!cur);
    });
    this.root.querySelector('#ingame-toggle-exact')?.addEventListener('click', () => {
      audio.play('click');
      const cur = this.engine.getSettings().exactGoal;
      this.engine.setExactGoal(!cur);
    });
    this.root.querySelector('#btn-settings-open-join')?.addEventListener('click', () => {
      audio.play('click');
      this.openInGameModal('join');
    });
    this.root.querySelector('#btn-settings-full-setup')?.addEventListener('click', () => {
      audio.play('click');
      this.inGameModal = null;
      this.engine.resume();
      this.engine.setScreen('setup');
    });
    this.root.querySelector('#btn-settings-title')?.addEventListener('click', () => {
      audio.play('click');
      this.inGameModal = null;
      this.engine.resume();
      this.engine.setScreen('title');
    });
  }

  private renderGameOver(): void {
    const players = [...this.engine.getPlayers()].sort((a, b) => {
      if (a.finished && b.finished) return (a.rank || 999) - (b.rank || 999);
      if (a.finished) return -1;
      if (b.finished) return 1;
      if (b.points !== a.points) return b.points - a.points;
      return b.position - a.position;
    });

    const top3 = players.slice(0, 3);

    this.root.innerHTML = `
      <div class="results-shell">
        <div class="results-head">
          <h2>🏆 最終結果発表！</h2>
        </div>
        <div class="podium-row">
          ${top3
            .map(
              (p, i) => `<div class="podium-card ${i === 0 ? 'rank-1' : ''}">
                <div style="font-size:20px;font-weight:800;margin-bottom:6px;">
                  ${i === 0 ? '🥇 1位' : i === 1 ? '🥈 2位' : '🥉 3位'}
                </div>
                <div style="display:flex;justify-content:center;margin-bottom:6px;">
                  ${this.renderAvatarHtml(p, 52)}
                </div>
                <div style="font-weight:800;font-size:15px;">${this.escapeHtml(p.name)}</div>
                <div style="font-size:16px;font-weight:800;color:#c4412f;margin-top:4px;">${p.points} pt</div>
                <div style="font-size:11px;color:#6e5544;">ゴール順位: ${p.rank ? `${p.rank}位` : '未到達'}</div>
              </div>`
            )
            .join('')}
        </div>
        <div class="results-table-wrap">
          <table class="results-table">
            <thead>
              <tr>
                <th>順位</th>
                <th>参加者</th>
                <th>ゴール順</th>
                <th>順位pt</th>
                <th>マスpt</th>
                <th>合計pt</th>
              </tr>
            </thead>
            <tbody>
              ${players
                .map(
                  (p, i) => `<tr>
                    <td><strong>${i + 1}位</strong></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;">
                        ${this.renderAvatarHtml(p, 28)}
                        <span>${this.escapeHtml(p.name)}</span>
                      </div>
                    </td>
                    <td>${p.rank ? `${p.rank}位` : `未ゴール (${p.position}マス)`}</td>
                    <td>${p.rankPoints} pt</td>
                    <td>${p.tileBonusPoints >= 0 ? `+${p.tileBonusPoints}` : p.tileBonusPoints} pt</td>
                    <td><strong>${p.points} pt</strong></td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
        <div class="results-foot">
          <button id="btn-replay-same" class="btn btn-primary">🎲 同じ設定でもう一度</button>
          <button id="btn-results-setup" class="btn btn-gold">⚙️ 設定を変更する</button>
          <button id="btn-results-title" class="btn">タイトルへ</button>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-replay-same')?.addEventListener('click', () => {
      audio.play('click');
      this.engine.startMatch();
    });
    this.root.querySelector('#btn-results-setup')?.addEventListener('click', () => {
      audio.play('click');
      this.engine.setScreen('setup');
    });
    this.root.querySelector('#btn-results-title')?.addEventListener('click', () => {
      audio.play('click');
      this.engine.setScreen('title');
    });
  }

  private getInvalidPlayerIndices(settings: GameSettings): number[] {
    const res: number[] = [];
    for (let i = 0; i < settings.playerCount; i++) {
      if (!settings.players[i]?.name?.trim()) {
        res.push(i);
      }
    }
    return res;
  }

  private refreshSetupValidationFooter(): void {
    const settings = this.engine.getSettings();
    const invalidIndices = this.getInvalidPlayerIndices(settings);
    const msgEl = this.root.querySelector('#setup-validation');
    const launchBtn = this.root.querySelector('#btn-setup-launch') as HTMLButtonElement | null;
    if (msgEl) {
      if (invalidIndices.length > 0) {
        msgEl.className = 'validation-msg';
        msgEl.textContent = `⚠ 未入力の参加者名があります（名前は必須です：${invalidIndices.slice(0, 5).map((i) => `#${i + 1}`).join(', ')}${invalidIndices.length > 5 ? '…' : ''}）`;
      } else {
        msgEl.className = '';
        msgEl.setAttribute('style', 'font-size:13px;font-weight:700;color:#197c69;');
        msgEl.textContent = `✓ 準備OK！（${settings.playerCount}人 / ${settings.tileCount}マス / ピッタリ:${settings.exactGoal ? 'ON' : 'OFF'} / 回数合わせ:${settings.equalizeJoinRolls ? 'ON' : 'OFF'}）`;
      }
    }
    if (launchBtn) {
      launchBtn.disabled = invalidIndices.length > 0;
    }
  }

  private renderAvatarHtml(p: PlayerConfig | PlayerRuntime, sizePx: number): string {
    const preset = PRESET_AVATARS.find((a) => a.id === p.avatarPreset) || PRESET_AVATARS[0];
    if (p.avatarDataUrl) {
      return `<div class="avatar-circle" style="width:${sizePx}px;height:${sizePx}px;border-color:${p.color};">
        <img src="${this.escapeAttr(p.avatarDataUrl)}" alt="">
      </div>`;
    }
    const fontSize = Math.round(sizePx * 0.5);
    return `<div class="avatar-circle" style="width:${sizePx}px;height:${sizePx}px;background:${p.color};color:#fff;font-size:${fontSize}px;">
      ${preset.symbol}
    </div>`;
  }

  private async resizeUploadedAvatar(file: File): Promise<string | null> {
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('load failed'));
        img.src = url;
      });
      URL.revokeObjectURL(url);

      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 96;
      const ctx = canvas.getContext('2d')!;
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) * 0.5;
      const sy = (img.height - minSide) * 0.5;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 96, 96);
      return canvas.toDataURL('image/jpeg', 0.8);
    } catch {
      return null;
    }
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private escapeAttr(str: string): string {
    return this.escapeHtml(str).replace(/'/g, '&#39;');
  }
}
