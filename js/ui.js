/* ============================================
   PIRATE SPARKS - UI (DOM + Modais + Render)
   ============================================ */

const UI = (() => {
  let currentView = 'library';
  let editingGameId = null;
  let deleteGameId = null;
  let currentCoverImage = '';

  // ---- TOAST SYSTEM ----
  function showToast(type, title, msg) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = {
      success: '&#10003;',
      error: '&#10007;',
      warning: '&#9888;',
      info: '&#8505;'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `
      <div class="toast__icon">${icons[type] || icons.info}</div>
      <div class="toast__content">
        <div class="toast__title">${title}</div>
        ${msg ? `<div class="toast__msg">${msg}</div>` : ''}
      </div>
      <div class="toast__close" onclick="this.parentElement.remove()">&#10005;</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast--exit');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // ---- NAVIGATION ----
  function switchView(viewName) {
    currentView = viewName;

    document.querySelectorAll('.view').forEach(v => v.classList.remove('view--active'));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add('view--active');

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('nav-item--active'));
    const navItem = document.querySelector(`[data-view="${viewName}"]`);
    if (navItem) navItem.classList.add('nav-item--active');

    const title = document.getElementById('header-title');
    const titles = {
      library: 'Minha Biblioteca',
      dashboard: 'Dashboard',
      settings: 'Configuracoes'
    };
    if (title) title.textContent = titles[viewName] || viewName;

    if (viewName === 'dashboard') Dashboard.render();
    if (viewName === 'library') renderGamesGrid();

    updateGameCount();
  }

  // ---- GAME CARDS RENDERING ----
  function renderGamesGrid(customGames) {
    const container = document.getElementById('games-grid');
    if (!container) return;

    const query = document.getElementById('search-input')?.value || '';
    let games = customGames || Store.searchGames(query);
    games = Store.sortGames(games, Store.getState().settings.sortBy);

    if (games.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state__icon">&#128190;</div>
          <div class="empty-state__title">${query ? 'Nenhum resultado' : 'Biblioteca Vazia'}</div>
          <div class="empty-state__text">
            ${query
              ? 'Nenhum jogo encontrado para essa busca.'
              : 'Clique no botao "Adicionar Jogo" para comecar a montar sua colecao!'}
          </div>
          ${!query ? '<button class="btn btn--primary btn--lg" onclick="UI.openAddModal()">&#10010; Adicionar Primeiro Jogo</button>' : ''}
        </div>
      `;
      return;
    }

    container.innerHTML = games.map((game, i) => renderGameCard(game, i)).join('');
  }

  function renderGameCard(game, index) {
    const compat = Hardware.checkCompatibility(game.requirements);
    const isPlaying = game.isPlaying;

    return `
      <div class="game-card ${isPlaying ? 'game-card--playing' : ''}"
           id="card-${game.id}"
           style="animation-delay: ${index * 0.05}s"
           data-game-id="${game.id}">
        <div class="game-card__cover">
          ${game.coverImage
            ? `<img src="${game.coverImage}" alt="${game.name}" class="game-card__cover-img" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
               <div class="game-card__cover-placeholder" style="display:none">${game.coverIcon}</div>`
            : `<div class="game-card__cover-placeholder">${game.coverIcon}</div>`
          }
          <div class="game-card__status">
            ${isPlaying
              ? '<span class="badge badge--playing"><span class="timer__dot"></span> Rastreando</span>'
              : Hardware.getCompatBadgeHTML(compat.overall)}
          </div>
        </div>
        <div class="game-card__body">
          <div class="game-card__name" title="${game.name}">${game.name}</div>
          <div class="game-card__desc">${game.description || 'Sem descricao'}</div>
          <div class="game-card__meta">
            <span class="game-card__time">&#9201; ${Games.formatPlayTime(game.totalPlayTime)}</span>
            ${game.genre ? `<span class="game-card__genre">${game.genre}</span>` : ''}
          </div>
          ${isPlaying ? `
            <div class="timer" id="timer-${game.id}">
              <span class="timer__dot"></span>
              <span class="timer__value">00:00</span>
            </div>
          ` : ''}
        </div>
        <div class="game-card__actions">
          ${isPlaying
            ? `<button class="btn btn--stop" onclick="App.handleStopGame('${game.id}')">&#9632; Parar</button>`
            : `<button class="btn btn--play" onclick="App.handlePlayGame('${game.id}')">&#9654; Jogar</button>`
          }
          ${!isPlaying
            ? `<button class="btn btn--ghost btn--icon btn--track" onclick="App.handleTrackGame('${game.id}')" title="Cronometro manual - rastrear tempo sem abrir pelo hub">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3L2 6"/><path d="M22 6l-3-3"/></svg>
              </button>`
            : ''
          }
          <button class="btn btn--ghost btn--icon" onclick="UI.openEditModal('${game.id}')" title="Editar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn btn--ghost btn--icon" onclick="UI.openDeleteConfirm('${game.id}')" title="Excluir">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </div>
    `;
  }

  // ---- MODAIS ----

  function openAddModal() {
    editingGameId = null;
    const modal = document.getElementById('game-modal');
    const form = document.getElementById('game-form');
    const title = document.getElementById('modal-title');

    if (title) title.innerHTML = '&#10010; Adicionar Jogo';
    if (form) form.reset();

    // Render cover icons
    renderCoverSelector(null);

    // Limpa sugestoes
    const suggestionsEl = document.getElementById('name-suggestions');
    if (suggestionsEl) suggestionsEl.innerHTML = '';

    // Limpa auto-preenchimento indicator
    const autoFillInfo = document.getElementById('auto-fill-info');
    if (autoFillInfo) autoFillInfo.style.display = 'none';

    // Limpa cover image
    currentCoverImage = '';
    updateSteamPreview('');

    clearFormErrors();
    showModal(modal);
  }

  function openEditModal(gameId) {
    editingGameId = gameId;
    const game = Store.getGameById(gameId);
    if (!game) return;

    const modal = document.getElementById('game-modal');
    const title = document.getElementById('modal-title');

    if (title) title.innerHTML = '&#9998; Editar Jogo';

    // Preenche form
    setValue('input-name', game.name);
    setValue('input-description', game.description);
    setValue('input-steam-link', game.steamLink);
    setValue('input-exe-path', game.exePath);
    setValue('input-genre', game.genre);
    setValue('input-cpu', game.requirements.cpu);
    setValue('input-gpu', game.requirements.gpu);
    setValue('input-ram', game.requirements.ram || '');

    // Cover image
    currentCoverImage = game.coverImage || '';
    updateSteamPreview(currentCoverImage);

    renderCoverSelector(game.coverIcon);
    clearFormErrors();
    showModal(modal);
  }

  function openDeleteConfirm(gameId) {
    deleteGameId = gameId;
    const game = Store.getGameById(gameId);
    if (!game) return;

    const modal = document.getElementById('delete-modal');
    const nameEl = document.getElementById('delete-game-name');
    if (nameEl) nameEl.textContent = game.name;

    showModal(modal);
  }

  function openCompatModal(gameId) {
    const game = Store.getGameById(gameId);
    if (!game) return;

    const modal = document.getElementById('compat-modal');
    const body = document.getElementById('compat-body');
    const specs = Hardware.getMySpecs();
    const compat = Hardware.checkCompatibility(game.requirements);

    const statusIcon = (status) => {
      if (status === 'pass') return '<div class="compat-row__status compat-row__status--pass">&#10003;</div>';
      if (status === 'fail') return '<div class="compat-row__status compat-row__status--fail">&#10007;</div>';
      if (status === 'warning') return '<div class="compat-row__status" style="background:rgba(255,145,0,0.15);color:var(--color-accent-orange)">&#9888;</div>';
      return '<div class="compat-row__status">-</div>';
    };

    const detectedTag = specs.detected
      ? '<span class="badge badge--compatible" style="font-size:0.65rem">&#9679; Detectado automaticamente</span>'
      : '<span class="badge badge--warning" style="font-size:0.65rem">&#9679; Valores estimados</span>';

    body.innerHTML = `
      <h3 style="margin-bottom: var(--space-sm); font-family: var(--font-display); font-size: var(--text-base);">
        ${game.name}
      </h3>
      <div style="margin-bottom: var(--space-md); display: flex; align-items: center; gap: var(--space-sm); flex-wrap: wrap;">
        ${Hardware.getCompatBadgeHTML(compat.overall)}
        ${detectedTag}
      </div>
      <div class="compat-panel">
        <div class="compat-panel__title">&#128187; Seu PC vs Requisitos Minimos</div>
        <div class="compat-row" style="font-weight:600; border-bottom: 2px solid var(--color-border);">
          <span class="compat-row__label">Componente</span>
          <span class="compat-row__label">Seu PC</span>
          <span class="compat-row__label">Requisito</span>
          <span class="compat-row__label">Status</span>
        </div>
        <div class="compat-row">
          <span class="compat-row__label">CPU</span>
          <span class="compat-row__your-spec">${specs.cpu}</span>
          <span class="compat-row__required">${game.requirements.cpu || 'N/A'}</span>
          ${statusIcon(compat.cpu)}
        </div>
        <div class="compat-row">
          <span class="compat-row__label">GPU</span>
          <span class="compat-row__your-spec">${specs.gpu}</span>
          <span class="compat-row__required">${game.requirements.gpu || 'N/A'}</span>
          ${statusIcon(compat.gpu)}
        </div>
        <div class="compat-row">
          <span class="compat-row__label">RAM</span>
          <span class="compat-row__your-spec">${specs.ram} GB</span>
          <span class="compat-row__required">${game.requirements.ram ? game.requirements.ram + ' GB' : 'N/A'}</span>
          ${statusIcon(compat.ram)}
        </div>
      </div>
      <div style="margin-top: var(--space-md); padding: var(--space-sm); background: rgba(0,229,255,0.05); border-radius: var(--radius-md); font-size: var(--text-xs); color: var(--color-text-muted); text-align: center;">
        &#128161; Analise inspirada em Can You Run It - Dados do seu PC detectados via WebGL e APIs do navegador
      </div>
    `;

    showModal(modal);
  }

  function showModal(modal) {
    if (!modal) return;
    modal.classList.add('modal-backdrop--visible');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('modal-backdrop--visible');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach(m => closeModal(m));
  }

  // ---- FORM HELPERS ----
  function setValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value || '';
  }

  function getValue(id) {
    const el = document.getElementById(id);
    return el ? el.value : '';
  }

  function clearFormErrors() {
    document.querySelectorAll('.form-error').forEach(e => {
      e.classList.remove('form-error--visible');
      e.textContent = '';
    });
    document.querySelectorAll('.form-input--error').forEach(e => {
      e.classList.remove('form-input--error');
    });
  }

  function showFormError(fieldId, message) {
    const input = document.getElementById(fieldId);
    const error = document.getElementById(`${fieldId}-error`);
    if (input) input.classList.add('form-input--error');
    if (error) {
      error.textContent = message;
      error.classList.add('form-error--visible');
    }
  }

  // ---- COVER SELECTOR ----
  let selectedCoverIcon = '&#127918;';

  function renderCoverSelector(currentIcon) {
    selectedCoverIcon = currentIcon || '&#127918;';
    const container = document.getElementById('cover-selector');
    if (!container) return;

    container.innerHTML = Games.coverIcons.map(icon => `
      <div class="cover-option ${icon === selectedCoverIcon ? 'cover-option--selected' : ''}"
           onclick="UI.selectCover(this, '${icon}')"
           data-icon="${icon}">
        ${icon}
      </div>
    `).join('');
  }

  function selectCover(el, icon) {
    selectedCoverIcon = icon;
    document.querySelectorAll('.cover-option').forEach(o => o.classList.remove('cover-option--selected'));
    el.classList.add('cover-option--selected');
  }

  function getSelectedCover() {
    return selectedCoverIcon;
  }

  // ---- FORM SUBMIT ----
  function handleFormSubmit() {
    clearFormErrors();

    const formData = {
      name: getValue('input-name'),
      description: getValue('input-description'),
      steamLink: getValue('input-steam-link'),
      exePath: getValue('input-exe-path'),
      genre: getValue('input-genre'),
      cpu: getValue('input-cpu'),
      gpu: getValue('input-gpu'),
      ram: getValue('input-ram'),
      coverIcon: getSelectedCover(),
      coverImage: currentCoverImage
    };

    let result;
    if (editingGameId) {
      result = Games.update(editingGameId, formData);
    } else {
      result = Games.create(formData);
    }

    if (!result.success) {
      Object.entries(result.errors).forEach(([field, msg]) => {
        const fieldMap = {
          name: 'input-name',
          exePath: 'input-exe-path',
          ram: 'input-ram'
        };
        if (fieldMap[field]) {
          showFormError(fieldMap[field], msg);
        }
      });
      return;
    }

    closeAllModals();
    renderGamesGrid();
    updateGameCount();

    showToast('success',
      editingGameId ? 'Jogo Atualizado!' : 'Jogo Adicionado!',
      `"${result.game.name}" foi ${editingGameId ? 'atualizado' : 'adicionado a sua biblioteca'}.`
    );

    editingGameId = null;
  }

  function handleDeleteConfirm() {
    if (!deleteGameId) return;

    const game = Store.getGameById(deleteGameId);
    const gameName = game ? game.name : 'Jogo';

    Games.remove(deleteGameId);
    closeAllModals();
    renderGamesGrid();
    updateGameCount();

    showToast('info', 'Jogo Removido', `"${gameName}" foi removido da biblioteca.`);
    deleteGameId = null;
  }

  // ---- GAME COUNT BADGE ----
  function updateGameCount() {
    const badge = document.getElementById('game-count-badge');
    if (badge) {
      const count = Store.getGames().length;
      badge.textContent = count;
      badge.style.display = count > 0 ? 'inline-block' : 'none';
    }
  }

  // ---- TIMER UPDATE HANDLER ----
  function handleTimerTick(e) {
    const { gameId, formatted } = e.detail;
    const timerEl = document.querySelector(`#timer-${gameId} .timer__value`);
    if (timerEl) timerEl.textContent = formatted;
  }

  // ---- SEARCH ----
  let searchTimeout = null;
  function handleSearch(query) {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      renderGamesGrid();
    }, 200);
  }

  // ---- SORT ----
  function handleSort(sortBy) {
    Store.getState().settings.sortBy = sortBy;
    renderGamesGrid();
  }

  // ---- AUTOCOMPLETE DE NOMES DE JOGOS ----
  let suggestTimeout = null;

  function handleGameNameAutocomplete(value) {
    clearTimeout(suggestTimeout);
    const suggestionsEl = document.getElementById('name-suggestions');
    if (!suggestionsEl) return;

    if (!value || value.length < 2) {
      suggestionsEl.innerHTML = '';
      return;
    }

    suggestTimeout = setTimeout(() => {
      const suggestions = Hardware.suggestGames(value);

      if (suggestions.length === 0) {
        suggestionsEl.innerHTML = '';
        return;
      }

      suggestionsEl.innerHTML = suggestions.map(s => `
        <div class="suggestion-item" onclick="UI.selectGameSuggestion('${s.key}')">
          <span class="suggestion-item__name">&#127918; ${s.name}</span>
          <span class="suggestion-item__info">
            ${s.minimum ? s.minimum.gpu || '' : ''}
          </span>
        </div>
      `).join('');
    }, 150);
  }

  function selectGameSuggestion(gameKey) {
    const reqs = Hardware.lookupGameRequirements(gameKey);
    if (!reqs) return;

    // Capitaliza o nome
    const name = gameKey.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    setValue('input-name', name);

    // Auto-preenche requisitos minimos
    if (reqs.minimum) {
      setValue('input-cpu', reqs.minimum.cpu || '');
      setValue('input-gpu', reqs.minimum.gpu || '');
      setValue('input-ram', reqs.minimum.ram || '');
    }

    // Fecha sugestoes
    const suggestionsEl = document.getElementById('name-suggestions');
    if (suggestionsEl) suggestionsEl.innerHTML = '';

    // Mostra indicador de auto-preenchimento
    const autoFillInfo = document.getElementById('auto-fill-info');
    if (autoFillInfo) {
      autoFillInfo.style.display = 'flex';
      autoFillInfo.innerHTML = `
        <span>&#10003;</span> Requisitos de <strong>${name}</strong> preenchidos automaticamente do banco de dados (${Hardware.getGameCount()} jogos)
      `;
    }

    // Roda analise de compat instantaneamente
    const compat = Hardware.checkCompatibility(reqs.minimum);
    showToast(
      compat.overall === 'compatible' ? 'success' : compat.overall === 'warning' ? 'warning' : 'error',
      'Analise Rapida',
      `${name}: ${compat.overall === 'compatible' ? 'Seu PC roda!' : compat.overall === 'warning' ? 'Seu PC roda, mas pode ter lentidao.' : 'Seu PC pode nao rodar este jogo.'}`
    );
  }

  // ---- STEAM LINK HANDLER ----

  function extractSteamAppId(url) {
    if (!url) return null;
    // Formatos: https://store.steampowered.com/app/1245620/ELDEN_RING/
    //           https://store.steampowered.com/app/1245620
    const match = url.match(/store\.steampowered\.com\/app\/(\d+)/i);
    return match ? match[1] : null;
  }

  function handleSteamLink(url) {
    const appId = extractSteamAppId(url);
    const preview = document.getElementById('steam-preview');

    if (!appId) {
      currentCoverImage = '';
      updateSteamPreview('');
      return;
    }

    // Monta URL da imagem do CDN da Steam (funciona sem CORS)
    const imageUrl = `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`;
    currentCoverImage = imageUrl;
    updateSteamPreview(imageUrl);

    showToast('info', 'Steam Detectado', `App ID: ${appId} - Imagem de capa carregada automaticamente.`);

    // Tenta buscar descricao via Steam API (pode falhar por CORS)
    fetchSteamDetails(appId);
  }

  function updateSteamPreview(imageUrl) {
    const preview = document.getElementById('steam-preview');
    if (!preview) return;

    if (imageUrl) {
      preview.style.display = 'block';
      preview.innerHTML = `
        <img src="${imageUrl}" alt="Capa do jogo"
             style="width: 100%; border-radius: var(--radius-md); border: 1px solid var(--color-border);"
             onerror="this.parentElement.innerHTML='<div style=&quot;padding:12px;color:var(--color-text-muted);font-size:var(--text-xs);text-align:center&quot;>Imagem nao encontrada para este App ID</div>'">
      `;
    } else {
      preview.style.display = 'none';
      preview.innerHTML = '';
    }
  }

  async function fetchSteamDetails(appId) {
    try {
      const resp = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}&l=brazilian`);
      if (!resp.ok) return;

      const data = await resp.json();
      const gameData = data[appId];

      if (gameData && gameData.success && gameData.data) {
        const info = gameData.data;

        // Preenche descricao se estiver vazia
        const descInput = document.getElementById('input-description');
        if (descInput && !descInput.value.trim() && info.short_description) {
          // Remove tags HTML
          const clean = info.short_description.replace(/<[^>]*>/g, '');
          descInput.value = clean.substring(0, 300);
        }

        // Preenche nome se estiver vazio
        const nameInput = document.getElementById('input-name');
        if (nameInput && !nameInput.value.trim() && info.name) {
          nameInput.value = info.name;
        }

        showToast('success', 'Dados da Steam', `Descricao de "${info.name}" importada com sucesso.`);
      }
    } catch (e) {
      // CORS pode bloquear - nao e problema, a imagem ja foi carregada
      console.log('[Steam] API bloqueada por CORS - usando apenas imagem do CDN');
    }
  }

  // ---- PUBLIC ----
  return {
    showToast,
    switchView,
    renderGamesGrid,
    openAddModal,
    openEditModal,
    openDeleteConfirm,
    openCompatModal,
    closeAllModals,
    handleFormSubmit,
    handleDeleteConfirm,
    handleTimerTick,
    handleSearch,
    handleSort,
    handleGameNameAutocomplete,
    selectGameSuggestion,
    handleSteamLink,
    updateGameCount,
    selectCover,
    get currentView() { return currentView; }
  };
})();
