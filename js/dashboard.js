/* ============================================
   PIRATE SPARKS - Dashboard (Estatisticas)
   ============================================ */

const Dashboard = (() => {
  const CHART_COLORS = [
    '#a0a0b0', '#707080', '#585868', '#888898',
    '#9898a8', '#686878', '#b0b0b8'
  ];

  /**
   * Renderiza o dashboard completo
   */
  function render() {
    const container = document.getElementById('view-dashboard');
    if (!container) return;

    const stats = Games.getStats();

    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-header__title">
          Dashboard
        </h2>
      </div>

      <div class="dashboard">
        <!-- Stats Cards -->
        <div class="stats-row">
          <div class="stat-card" style="animation-delay: 0.05s">
            <div class="stat-card__label">Total de Jogos</div>
            <div class="stat-card__value">${stats.totalGames}</div>
            <div class="stat-card__sub">jogos na biblioteca</div>
          </div>
          <div class="stat-card" style="animation-delay: 0.1s">
            <div class="stat-card__label">Tempo Total</div>
            <div class="stat-card__value">${Games.formatPlayTime(stats.totalPlayTime)}</div>
            <div class="stat-card__sub">de tempo rastreado</div>
          </div>
          <div class="stat-card" style="animation-delay: 0.15s">
            <div class="stat-card__label">Sessoes</div>
            <div class="stat-card__value">${stats.totalSessions}</div>
            <div class="stat-card__sub">sessoes registradas</div>
          </div>
          <div class="stat-card" style="animation-delay: 0.2s">
            <div class="stat-card__label">Ativo</div>
            <div class="stat-card__value">${stats.playingNow}</div>
            <div class="stat-card__sub">${stats.playingNow === 1 ? 'jogo rastreando' : 'jogos rastreando'}</div>
          </div>
        </div>

        <!-- Jogo mais jogado -->
        ${stats.mostPlayed && stats.mostPlayed.totalPlayTime > 0 ? `
        <div class="chart-card" style="animation-delay: 0.22s">
          <div class="chart-card__header">
            <div>
              <div class="chart-card__title">Jogo Mais Jogado</div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: var(--space-lg); padding: var(--space-md) 0;">
            <div style="width: 48px; height: 48px; background: var(--color-bg-tertiary); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; font-size: 1.4rem; flex-shrink: 0;">
              ${stats.mostPlayed.coverIcon}
            </div>
            <div style="flex: 1; min-width: 0;">
              <div style="font-weight: var(--weight-bold); font-size: var(--text-base); color: var(--color-text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                ${stats.mostPlayed.name}
              </div>
              <div style="font-size: var(--text-xs); color: var(--color-text-muted); margin-top: 2px;">
                ${stats.mostPlayed.genre} | ${stats.mostPlayed.sessions.length} sessoes
              </div>
            </div>
            <div style="text-align: right; flex-shrink: 0;">
              <div style="font-family: var(--font-mono); font-size: var(--text-lg); font-weight: var(--weight-bold); color: var(--color-text-primary);">
                ${Games.formatPlayTime(stats.mostPlayed.totalPlayTime)}
              </div>
              <div style="font-size: var(--text-xs); color: var(--color-text-muted);">tempo total</div>
            </div>
          </div>
        </div>
        ` : ''}

        <!-- Charts -->
        <div class="charts-grid">
          <!-- Bar Chart: Tempo por jogo -->
          <div class="chart-card" style="animation-delay: 0.25s">
            <div class="chart-card__header">
              <div>
                <div class="chart-card__title">Tempo por Jogo</div>
                <div class="chart-card__subtitle">Top 7 mais jogados</div>
              </div>
            </div>
            <div id="bar-chart-container" class="bar-chart">
              ${renderBarChart(stats.timeByGame)}
            </div>
          </div>

          <!-- Donut: Generos -->
          <div class="chart-card" style="animation-delay: 0.3s">
            <div class="chart-card__header">
              <div>
                <div class="chart-card__title">Distribuicao por Genero</div>
                <div class="chart-card__subtitle">Composicao da biblioteca</div>
              </div>
            </div>
            <div class="donut-chart">
              <div class="donut-chart__visual">
                <canvas id="genre-donut-canvas"></canvas>
                <div class="donut-chart__center">
                  <div class="donut-chart__center-value">${stats.totalGames}</div>
                  <div class="donut-chart__center-label">jogos</div>
                </div>
              </div>
              <div class="donut-chart__legend" id="genre-legend">
                ${renderGenreLegend(stats.genres)}
              </div>
            </div>
          </div>
        </div>

        <!-- Recent Sessions -->
        <div class="chart-card" style="animation-delay: 0.35s">
          <div class="chart-card__header">
            <div>
              <div class="chart-card__title">Historico de Sessoes</div>
              <div class="chart-card__subtitle">Atividade recente</div>
            </div>
          </div>
          ${renderSessionList(stats.recentSessions)}
        </div>
      </div>
    `;

    // Desenha donut chart no canvas
    setTimeout(() => drawDonutChart(stats.genres), 100);
  }

  /**
   * Renderiza as barras do grafico
   */
  function renderBarChart(timeByGame) {
    if (timeByGame.length === 0) {
      return `<div class="empty-state" style="width:100%;padding:2rem">
        <div class="empty-state__text">Nenhum dado de tempo registrado.</div>
      </div>`;
    }

    const maxTime = Math.max(...timeByGame.map(g => g.totalPlayTime));

    return timeByGame.map((game, i) => {
      const heightPercent = maxTime > 0 ? (game.totalPlayTime / maxTime) * 100 : 0;
      return `
        <div class="bar-chart__col">
          <div class="bar-chart__value">${Games.formatPlayTime(game.totalPlayTime)}</div>
          <div class="bar-chart__bar bar-chart__bar--${(i % 7) + 1}"
               style="height: ${Math.max(heightPercent, 2)}%"
               title="${game.name}: ${Games.formatPlayTime(game.totalPlayTime)}">
          </div>
          <div class="bar-chart__label" title="${game.name}">${game.name}</div>
        </div>
      `;
    }).join('');
  }

  /**
   * Renderiza legenda dos generos
   */
  function renderGenreLegend(genres) {
    const entries = Object.entries(genres);
    if (entries.length === 0) {
      return '<span style="color: var(--color-text-muted); font-size: var(--text-xs)">Nenhum genero cadastrado</span>';
    }

    return entries.map(([genre, count], i) => `
      <div class="donut-chart__legend-item">
        <div class="donut-chart__legend-dot" style="background: ${CHART_COLORS[i % CHART_COLORS.length]}"></div>
        ${genre} (${count})
      </div>
    `).join('');
  }

  /**
   * Desenha donut chart com Canvas API
   */
  function drawDonutChart(genres) {
    const canvas = document.getElementById('genre-donut-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const size = 160;
    canvas.width = size * 2;
    canvas.height = size * 2;
    ctx.scale(2, 2); // Retina

    const entries = Object.entries(genres);
    const total = entries.reduce((acc, [, v]) => acc + v, 0);

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, 60, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 20;
      ctx.stroke();
      return;
    }

    const cx = size / 2;
    const cy = size / 2;
    const radius = 60;
    const lineWidth = 20;
    let startAngle = -Math.PI / 2;

    entries.forEach(([, count], i) => {
      const sliceAngle = (count / total) * Math.PI * 2;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.strokeStyle = CHART_COLORS[i % CHART_COLORS.length];
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.stroke();

      startAngle = endAngle + 0.04;
    });
  }

  /**
   * Renderiza lista de sessoes recentes
   */
  function renderSessionList(sessions) {
    if (sessions.length === 0) {
      return `<div class="empty-state" style="padding: 2rem">
        <div class="empty-state__text">Nenhuma sessao registrada ainda.</div>
      </div>`;
    }

    const items = sessions.map((s, i) => `
      <div class="session-item" style="animation-delay: ${0.35 + i * 0.03}s">
        <div class="session-item__index">${String(i + 1).padStart(2, '0')}</div>
        <div class="session-item__info">
          <div class="session-item__name">${s.gameName}</div>
          <div class="session-item__date">${Games.formatDate(s.date)}</div>
        </div>
        <div class="session-item__duration">${Games.formatPlayTime(s.duration)}</div>
      </div>
    `).join('');

    return `<div class="session-list">${items}</div>`;
  }

  return { render };
})();
