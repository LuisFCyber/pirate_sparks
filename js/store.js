/* ============================================
   PIRATE SPARKS - Store (Estado + Persistencia)
   ============================================ */

const Store = (() => {
  const STORAGE_KEY = 'pirate_sparks_data';

  const defaultState = {
    games: [],
    settings: {
      sortBy: 'name',
      viewMode: 'grid',
      searchQuery: ''
    }
  };

  let state = null;
  let listeners = [];

  // -- UUID Generator --
  function generateId() {
    return 'ps_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
  }

  // -- Persistencia Local (RNF-03) --
  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...defaultState, ...parsed };
      }
    } catch (e) {
      console.warn('[Store] Erro ao carregar dados:', e);
    }
    return { ...defaultState };
  }

  function saveToStorage() {
    try {
      const toSave = {
        games: state.games.map(g => ({
          ...g,
          isPlaying: false,
          currentSessionStart: null
        })),
        settings: state.settings
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) {
      console.warn('[Store] Erro ao salvar dados:', e);
    }
  }

  // -- Notificacao de listeners --
  function notify(event, data) {
    listeners.forEach(fn => {
      try { fn(event, data, state); } catch(e) { console.error('[Store] Listener error:', e); }
    });
  }

  // -- API Publica --
  function init() {
    state = loadFromStorage();
    state.games.forEach(g => {
      g.isPlaying = false;
      g.currentSessionStart = null;
    });
    return state;
  }

  function getState() {
    return state;
  }

  function getGames() {
    return state.games;
  }

  function getGameById(id) {
    return state.games.find(g => g.id === id) || null;
  }

  function addGame(gameData) {
    const game = {
      id: generateId(),
      name: gameData.name.trim(),
      description: gameData.description ? gameData.description.trim() : '',
      steamLink: gameData.steamLink ? gameData.steamLink.trim() : '',
      exePath: gameData.exePath ? gameData.exePath.trim() : '',
      genre: gameData.genre || 'Outros',
      coverIcon: gameData.coverIcon || '&#127918;',
      coverImage: gameData.coverImage || '',
      requirements: {
        cpu: gameData.cpu || '',
        gpu: gameData.gpu || '',
        ram: gameData.ram ? parseInt(gameData.ram) : 0
      },
      totalPlayTime: 0,
      sessions: [],
      addedAt: new Date().toISOString(),
      lastPlayed: null,
      isPlaying: false,
      currentSessionStart: null
    };

    state.games.push(game);
    saveToStorage();
    notify('game:added', game);
    return game;
  }

  function updateGame(id, updates) {
    const idx = state.games.findIndex(g => g.id === id);
    if (idx === -1) return null;

    const game = state.games[idx];
    if (updates.name !== undefined) game.name = updates.name.trim();
    if (updates.description !== undefined) game.description = updates.description.trim();
    if (updates.steamLink !== undefined) game.steamLink = updates.steamLink.trim();
    if (updates.exePath !== undefined) game.exePath = updates.exePath.trim();
    if (updates.genre !== undefined) game.genre = updates.genre;
    if (updates.coverIcon !== undefined) game.coverIcon = updates.coverIcon;
    if (updates.coverImage !== undefined) game.coverImage = updates.coverImage;
    if (updates.cpu !== undefined) game.requirements.cpu = updates.cpu;
    if (updates.gpu !== undefined) game.requirements.gpu = updates.gpu;
    if (updates.ram !== undefined) game.requirements.ram = parseInt(updates.ram);

    saveToStorage();
    notify('game:updated', game);
    return game;
  }

  function removeGame(id) {
    const idx = state.games.findIndex(g => g.id === id);
    if (idx === -1) return false;

    const removed = state.games.splice(idx, 1)[0];
    saveToStorage();
    notify('game:removed', removed);
    return true;
  }

  function startPlaying(id) {
    const game = getGameById(id);
    if (!game) return null;

    game.isPlaying = true;
    game.currentSessionStart = Date.now();
    game.lastPlayed = new Date().toISOString();
    notify('game:playing', game);
    return game;
  }

  function stopPlaying(id) {
    const game = getGameById(id);
    if (!game || !game.isPlaying) return null;

    const duration = Math.floor((Date.now() - game.currentSessionStart) / 1000);

    game.isPlaying = false;
    game.totalPlayTime += duration;
    game.sessions.push({
      date: new Date().toISOString(),
      duration: duration
    });
    game.currentSessionStart = null;

    saveToStorage();
    notify('game:stopped', { game, duration });
    return { game, duration };
  }

  function getPlayingGames() {
    return state.games.filter(g => g.isPlaying);
  }

  function searchGames(query) {
    if (!query) return state.games;
    const q = query.toLowerCase();
    return state.games.filter(g =>
      g.name.toLowerCase().includes(q) ||
      g.description.toLowerCase().includes(q) ||
      g.genre.toLowerCase().includes(q)
    );
  }

  function sortGames(games, sortBy) {
    const sorted = [...games];
    switch (sortBy) {
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'recent':
        sorted.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
        break;
      case 'playtime':
        sorted.sort((a, b) => b.totalPlayTime - a.totalPlayTime);
        break;
      case 'last-played':
        sorted.sort((a, b) => {
          if (!a.lastPlayed && !b.lastPlayed) return 0;
          if (!a.lastPlayed) return 1;
          if (!b.lastPlayed) return -1;
          return new Date(b.lastPlayed) - new Date(a.lastPlayed);
        });
        break;
      default:
        break;
    }
    return sorted;
  }

  function subscribe(fn) {
    listeners.push(fn);
    return () => {
      listeners = listeners.filter(l => l !== fn);
    };
  }

  function exportData() {
    return JSON.stringify(state, null, 2);
  }

  function importData(jsonStr) {
    try {
      const data = JSON.parse(jsonStr);
      if (data.games && Array.isArray(data.games)) {
        state = { ...defaultState, ...data };
        saveToStorage();
        notify('data:imported', state);
        return true;
      }
    } catch(e) {
      console.error('[Store] Import failed:', e);
    }
    return false;
  }

  return {
    init,
    getState,
    getGames,
    getGameById,
    addGame,
    updateGame,
    removeGame,
    startPlaying,
    stopPlaying,
    getPlayingGames,
    searchGames,
    sortGames,
    subscribe,
    generateId,
    exportData,
    importData
  };
})();
