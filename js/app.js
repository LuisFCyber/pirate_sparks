/* ============================================
   PIRATE SPARKS - App (Inicializacao)
   ============================================ */

const App = (() => {
  async function init() {
    // 1. Inicializa Store
    Store.init();

    // 1.5 Detecta hardware real (async)
    await Hardware.detectHardware();

    // 2. Registra listener global
    Store.subscribe((event, data) => {
      if (event === 'game:playing' || event === 'game:stopped') {
        UI.renderGamesGrid();
        if (UI.currentView === 'dashboard') Dashboard.render();
      }
    });

    // 3. Event listener do timer
    document.addEventListener('pirate:timer-tick', UI.handleTimerTick);

    // 4. Navegacao sidebar
    document.querySelectorAll('.nav-item[data-view]').forEach(item => {
      item.addEventListener('click', () => {
        UI.switchView(item.dataset.view);
      });
    });

    // 5. Busca
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        UI.handleSearch(e.target.value);
      });
    }

    // 6. Botao adicionar
    const addBtn = document.getElementById('btn-add-game');
    if (addBtn) {
      addBtn.addEventListener('click', UI.openAddModal);
    }

    // 7. Form submit
    const saveBtn = document.getElementById('btn-save-game');
    if (saveBtn) {
      saveBtn.addEventListener('click', UI.handleFormSubmit);
    }

    // 8. Delete confirm
    const confirmDeleteBtn = document.getElementById('btn-confirm-delete');
    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', UI.handleDeleteConfirm);
    }

    // 9. Fechar modais
    document.querySelectorAll('.modal__close').forEach(btn => {
      btn.addEventListener('click', () => {
        UI.closeAllModals();
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) UI.closeAllModals();
      });
    });

    document.querySelectorAll('[data-action="cancel"]').forEach(btn => {
      btn.addEventListener('click', UI.closeAllModals);
    });

    // 10. Tecla ESC fecha modais
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') UI.closeAllModals();
    });

    // 11. Sort dropdown
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        UI.handleSort(e.target.value);
      });
    }

    // 12. Menu mobile
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (menuToggle && sidebar) {
      menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('sidebar--open');
        if (overlay) overlay.classList.toggle('sidebar-overlay--visible');
      });
      if (overlay) {
        overlay.addEventListener('click', () => {
          sidebar.classList.remove('sidebar--open');
          overlay.classList.remove('sidebar-overlay--visible');
        });
      }
    }

    // 13. Autocomplete do nome do jogo
    const nameInput = document.getElementById('input-name');
    if (nameInput) {
      nameInput.addEventListener('input', (e) => {
        UI.handleGameNameAutocomplete(e.target.value);
      });
    }

    // 13.5 Steam link auto-detect
    const steamInput = document.getElementById('input-steam-link');
    if (steamInput) {
      steamInput.addEventListener('input', (e) => {
        UI.handleSteamLink(e.target.value);
      });
      steamInput.addEventListener('paste', (e) => {
        setTimeout(() => UI.handleSteamLink(steamInput.value), 100);
      });
    }

    // 14. Renderiza view inicial
    UI.switchView('library');
    UI.updateGameCount();

    // 15. Hardware info na sidebar
    renderHardwareInfo();

    console.log('[Pirate Sparks] Hub inicializado com sucesso!');
    console.log('[Hardware] Specs detectadas:', Hardware.getMySpecs());
  }

  function renderHardwareInfo() {
    const container = document.getElementById('hw-info');
    if (!container) return;

    const specs = Hardware.getMySpecs();
    const statusDot = specs.detected
      ? '<span style="color: var(--color-accent-green)">&#9679;</span>'
      : '<span style="color: var(--color-accent-orange)">&#9679;</span>';

    container.innerHTML = `
      <div class="hw-info__label">${statusDot} Hardware ${specs.detected ? 'Detectado' : 'Estimado'}</div>
      <div class="hw-info__item">
        <span>&#9654;</span> ${specs.cpu}
      </div>
      <div class="hw-info__item">
        <span>&#9654;</span> ${specs.gpu}
      </div>
      <div class="hw-info__item">
        <span>&#9654;</span> ${specs.ram}GB RAM
      </div>
      <div class="hw-info__item">
        <span>&#9654;</span> ${specs.os}
      </div>
      <div class="hw-info__item">
        <span>&#9654;</span> ${specs.screenRes}
      </div>
      <div style="margin-top: var(--space-sm); font-size: 0.6rem; color: var(--color-text-muted);">
        Base: ${Hardware.getGameCount()} jogos
      </div>
    `;
  }

  function handlePlayGame(gameId) {
    const result = Launcher.launchGame(gameId);
    if (result.success) {
      UI.showToast('success', 'Jogo Iniciado!', `"${result.game.name}" esta rodando. Clique "Parar" quando fechar o jogo.`);
    } else {
      UI.showToast('error', 'Erro', result.error);
    }
  }

  function handleStopGame(gameId) {
    const result = Launcher.stopGame(gameId);
    if (result.success) {
      UI.showToast('info', 'Sessao Registrada',
        `"${result.game.name}" - Tempo: ${Games.formatPlayTime(result.duration)}`);
    } else {
      UI.showToast('error', 'Erro', result.error);
    }
  }

  function handleTrackGame(gameId) {
    const game = Store.getGameById(gameId);
    if (!game) return;

    const result = Launcher.launchGame(gameId);
    if (result.success) {
      UI.showToast('info', 'Cronometro Iniciado',
        `Rastreando tempo de "${game.name}". Abra o jogo normalmente e clique "Parar" quando terminar.`);
    } else {
      UI.showToast('error', 'Erro', result.error);
    }
  }

  // Expoe globalmente
  return {
    init,
    handlePlayGame,
    handleStopGame,
    handleTrackGame
  };
})();

// Boot
document.addEventListener('DOMContentLoaded', App.init);
