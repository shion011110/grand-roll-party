import * as THREE from 'three';
import { audio } from './audio';
import { createDefaultSettings, createPlayerConfig } from './constants';
import { loadCustomEvents, loadSavedSettings } from './platform';
import { SugorokuScene3D } from './scene3d';
import { SugorokuEngine } from './sugorokuEngine';
import type { GameSettings } from './types';
import { SugorokuUI } from './ui';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui-root') as HTMLElement;

  const scene3d = new SugorokuScene3D(canvas);
  const initialSettings = createDefaultSettings();

  let ui: SugorokuUI;
  const engine = new SugorokuEngine(scene3d, initialSettings, () => {
    ui?.render();
  });
  ui = new SugorokuUI(uiRoot, engine, scene3d);

  // Sync window.game handle for deterministic testing and inspection
  const syncWindowGame = () => {
    const active = engine.getActivePlayer();
    window.game = {
      state: {
        screen: engine.getScreen(),
        score: active?.points ?? 0,
        lives: engine.getSettings().playerCount,
        player: active
          ? {
              index: active.index,
              name: active.name,
              position: active.position,
              points: active.points,
            }
          : null,
        turnPhase: engine.getTurnPhase(),
        tileCount: engine.getSettings().tileCount,
        playerCount: engine.getSettings().playerCount,
        finishedCount: engine.getFinishedCount(),
        lastRoll: engine.getLastRoll(),
        exactGoal: engine.getSettings().exactGoal,
        equalizeJoinRolls: engine.getSettings().equalizeJoinRolls,
        remainingCatchUpRolls: active ? engine.getRemainingCatchUpRolls(active) : 0,
      },
      sim(seconds: number) {
        engine.sim(seconds);
        syncWindowGame();
      },
      pause() {
        engine.pause();
      },
      resume() {
        engine.resume();
      },
      rollDice() {
        engine.rollDice();
        syncWindowGame();
      },
    };
  };

  syncWindowGame();
  ui.render();

  // Keyboard shortcuts (Space/Enter to roll dice, C to toggle camera)
  window.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (engine.getScreen() === 'playing') {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        audio.unlockAndStartBgm();
        engine.rollDice();
      } else if (e.code === 'KeyC') {
        const next = scene3d.getCameraMode() === 'follow' ? 'overview' : 'follow';
        scene3d.setCameraMode(next);
        ui.render();
      }
    }
  });

  // Load 3D GLB assets + textures + saved custom events in the background without blocking startup
  void (async () => {
    await scene3d.loadAssets();
    engine.rebuildBoardPreview();
    engine.resetMatch(false);

    try {
      const [customEvents, saved] = await Promise.all([loadCustomEvents(), loadSavedSettings()]);
      if (customEvents.length > 0) {
        engine.setCustomEvents(customEvents);
      }
      if (saved && engine.getScreen() === 'title') {
        const merged: GameSettings = {
          ...initialSettings,
          ...saved,
          playerCount: Math.max(2, Math.min(100, Number(saved.playerCount) || initialSettings.playerCount)),
          tileCount: Math.max(10, Math.min(100, Number(saved.tileCount) || initialSettings.tileCount)),
          exactGoal: typeof saved.exactGoal === 'boolean' ? saved.exactGoal : initialSettings.exactGoal,
          equalizeJoinRolls:
            typeof saved.equalizeJoinRolls === 'boolean'
              ? saved.equalizeJoinRolls
              : initialSettings.equalizeJoinRolls,
          players: Array.isArray(saved.players) && saved.players.length >= 2
            ? saved.players
            : initialSettings.players,
        };
        while (merged.players.length < merged.playerCount) {
          merged.players.push(createPlayerConfig(merged.players.length));
        }
        engine.updateSettings(merged);
      }
    } catch {
      // Safe fallback to defaults
    }

    ui.render();
  })();

  const timer = new THREE.Timer();
  const animate = (time: number) => {
    requestAnimationFrame(animate);
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05);
    engine.step(dt, false);
    syncWindowGame();
    scene3d.render();
  };
  requestAnimationFrame(animate);
}

void bootstrap();
