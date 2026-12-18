import { MISSIONS } from './levels.js';

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export class HudController {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.selectedMission = 0;

    this.elMissionIndex = document.getElementById('hud-mission-index');
    this.elMissionName = document.getElementById('hud-mission-name');
    this.elObjective = document.getElementById('hud-objective');
    this.elStealthPill = document.getElementById('hud-stealth-pill');
    this.elStealthLabel = document.getElementById('hud-stealth-label');
    this.elAlertPill = document.getElementById('hud-alert-pill');
    this.elAlertFill = document.getElementById('hud-alert-fill');
    this.elAlertText = document.getElementById('hud-alert-text');
    this.elRelics = document.getElementById('hud-relics');
    this.elChimes = document.getElementById('hud-chimes');
    this.elTimer = document.getElementById('hud-timer');
    this.elExitState = document.getElementById('hud-exit-state');
    this.elPrompt = document.getElementById('hud-prompt');

    this.overlayTitle = document.getElementById('overlay-title');
    this.overlayComplete = document.getElementById('overlay-complete');
    this.overlayCaught = document.getElementById('overlay-caught');
    this.overlayPause = document.getElementById('overlay-pause');

    this.elMissionGrid = document.getElementById('mission-grid');
    this.btnPlay = document.getElementById('btn-play');
    this.btnAudio = document.getElementById('btn-audio');
    this.elCompleteTitle = document.getElementById('complete-title');
    this.elCompleteRank = document.getElementById('complete-rank');
    this.elCompleteStats = document.getElementById('complete-stats');
    this.btnNextMission = document.getElementById('btn-next-mission');
    this.elCaughtReason = document.getElementById('caught-reason');

    this.buildMissionCards();
    this.bindButtons();
  }

  buildMissionCards() {
    this.elMissionGrid.innerHTML = '';
    MISSIONS.forEach((m, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `mission-card${idx === this.selectedMission ? ' selected' : ''}`;
      card.dataset.index = String(idx);
      card.innerHTML = `
        <div class="mc-top">
          <span class="mc-num">MISSION ${m.roman}</span>
          <span class="mc-diff">${m.difficulty}</span>
        </div>
        <div class="mc-name">${m.name}</div>
        <div class="mc-desc">${m.description}</div>
        <div class="mc-stats">${m.guards.length} WATCH · ${m.relics.length} RELIC${m.relics.length > 1 ? 'S' : ''} · ${m.lanterns.length} LAMPS</div>
      `;
      card.addEventListener('click', () => {
        this.selectMissionCard(idx);
      });
      this.elMissionGrid.appendChild(card);
    });
  }

  selectMissionCard(index) {
    this.selectedMission = index;
    const cards = this.elMissionGrid.querySelectorAll('.mission-card');
    cards.forEach((c) => {
      c.classList.toggle('selected', Number(c.dataset.index) === index);
    });
    const spec = MISSIONS[index] ?? MISSIONS[0];
    this.btnPlay.textContent = `PLAY MISSION ${spec.roman}`;
  }

  bindButtons() {
    this.btnPlay.addEventListener('click', () => this.callbacks.onStartMission?.(this.selectedMission));
    this.btnAudio.addEventListener('click', () => this.callbacks.onToggleAudio?.());
    document.getElementById('btn-next-mission').addEventListener('click', () => this.callbacks.onNextMission?.());
    document.getElementById('btn-replay-win').addEventListener('click', () => this.callbacks.onRetry?.());
    document.getElementById('btn-menu-win').addEventListener('click', () => this.callbacks.onShowMenu?.());
    document.getElementById('btn-retry').addEventListener('click', () => this.callbacks.onRetry?.());
    document.getElementById('btn-menu-caught').addEventListener('click', () => this.callbacks.onShowMenu?.());
    document.getElementById('btn-resume').addEventListener('click', () => this.callbacks.onResume?.());
    document.getElementById('btn-pause-retry').addEventListener('click', () => this.callbacks.onRetry?.());
    document.getElementById('btn-pause-menu').addEventListener('click', () => this.callbacks.onShowMenu?.());
  }

  setAudioMuted(muted) {
    this.btnAudio.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
  }

  hideAllOverlays() {
    this.overlayTitle.hidden = true;
    this.overlayComplete.hidden = true;
    this.overlayCaught.hidden = true;
    this.overlayPause.hidden = true;
  }

  showTitleOverlay(selectedIndex = 0) {
    this.hideAllOverlays();
    this.selectMissionCard(selectedIndex);
    this.overlayTitle.hidden = false;
  }

  showPauseOverlay() {
    this.hideAllOverlays();
    this.overlayPause.hidden = false;
  }

  showCaughtOverlay(reason) {
    this.hideAllOverlays();
    this.elCaughtReason.textContent = reason;
    this.overlayCaught.hidden = false;
  }

  showMissionComplete(state) {
    this.hideAllOverlays();
    const alerts = state.stats.timesAlerted;
    const sus = state.stats.timesSuspicious;
    let rank = 'GHOST RANK · UNSEEN';
    if (alerts > 0) rank = 'PHANTOM RANK · RECOVERED';
    else if (sus > 0) rank = 'SHADOW RANK · CLEAN ESCAPE';

    this.elCompleteTitle.textContent = `${state.mission.roman}. ${state.mission.name}`;
    this.elCompleteRank.textContent = rank;
    this.elCompleteStats.innerHTML = `
      <div class="stat-cell"><span>CLEAR TIME</span><strong>${formatTime(state.elapsed)}</strong></div>
      <div class="stat-cell"><span>ALERTS</span><strong>${alerts}</strong></div>
      <div class="stat-cell"><span>CHIMES USED</span><strong>${state.stats.chimesThrown}</strong></div>
    `;
    const hasNext = state.missionIndex < MISSIONS.length - 1;
    this.btnNextMission.textContent = hasNext
      ? `MISSION ${MISSIONS[state.missionIndex + 1].roman}`
      : 'PLAY AGAIN (I)';
    this.overlayComplete.hidden = false;
  }

  updateHud(state) {
    this.elMissionIndex.textContent = state.mission.roman;
    this.elMissionName.textContent = state.mission.name;
    const collected = state.relics.filter((r) => r.collected).length;
    const total = state.relics.length;
    this.elObjective.textContent = state.exit.unlocked
      ? 'All relics secured — glide unseen into the glowing emerald EXIT!'
      : state.mission.objectiveText;

    const status = state.player.stealthStatus;
    this.elStealthLabel.textContent = status;
    this.elStealthPill.className =
      status === 'HIDDEN'
        ? 'pill pill-hidden'
        : status === 'SHADOWED' || status === 'DIM'
          ? 'pill pill-dim'
          : 'pill pill-exposed';

    let maxAwareness = 0;
    let highestState = 'patrol';
    for (let i = 0; i < state.guards.length; i++) {
      const g = state.guards[i];
      if (g.awareness > maxAwareness) maxAwareness = g.awareness;
      if (g.state === 'alerted') highestState = 'alerted';
      else if (g.state === 'searching' && highestState !== 'alerted') highestState = 'searching';
      else if (g.state === 'suspicious' && highestState === 'patrol') highestState = 'suspicious';
    }

    const pct = Math.round(maxAwareness * 100);
    this.elAlertFill.style.width = `${pct}%`;
    if (highestState === 'alerted' || highestState === 'searching') {
      this.elAlertPill.className = 'pill pill-alert';
      this.elAlertText.textContent = highestState === 'alerted' ? `ALERT ${pct}%` : `SEARCH ${pct}%`;
    } else if (highestState === 'suspicious') {
      this.elAlertPill.className = 'pill pill-suspicious';
      this.elAlertText.textContent = `SUSPICION ${pct}%`;
    } else {
      this.elAlertPill.className = 'pill pill-calm';
      this.elAlertText.textContent = 'PATROL';
    }

    this.elRelics.textContent = `${collected} / ${total}`;
    this.elChimes.textContent = String(state.player.chimesLeft);
    this.elTimer.textContent = formatTime(state.elapsed);
    this.elExitState.textContent = state.exit.unlocked ? 'OPEN' : 'LOCKED';
    this.elExitState.className = `counter-value ${state.exit.unlocked ? 'exit-open' : 'exit-locked'}`;

    if (state.contextPrompt && state.mode === 'playing') {
      this.elPrompt.textContent = state.contextPrompt;
      this.elPrompt.hidden = false;
    } else {
      this.elPrompt.hidden = true;
    }
  }
}
