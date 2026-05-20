/* ============================================
   PIRATE SPARKS - Games (CRUD + Validacoes)
   ============================================ */

const Games = (() => {
  /**
   * Valida dados do jogo antes de salvar
   * Regras: RN-01 (nome obrigatorio), RN-03 (sem duplicados), RNF-05 (exe valido)
   */
  function validate(data, editingId) {
    const errors = {};

    // RN-01: Nome obrigatorio
    if (!data.name || !data.name.trim()) {
      errors.name = 'O nome do jogo e obrigatorio.';
    }

    // RN-03: Nome nao duplicado
    if (data.name && data.name.trim()) {
      const existing = Store.getGames().find(g =>
        g.name.toLowerCase() === data.name.trim().toLowerCase() && g.id !== editingId
      );
      if (existing) {
        errors.name = 'Ja existe um jogo com esse nome na biblioteca.';
      }
    }

    // RNF-05: Validacao de executavel
    if (data.exePath && data.exePath.trim()) {
      const path = data.exePath.trim().toLowerCase();
      if (!path.endsWith('.exe')) {
        errors.exePath = 'Apenas arquivos .exe sao permitidos (RNF-05).';
      }
    }

    // RAM deve ser numero positivo
    if (data.ram && (isNaN(data.ram) || parseInt(data.ram) < 0)) {
      errors.ram = 'RAM deve ser um numero positivo (em GB).';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors
    };
  }

  /**
   * Cria um novo jogo na biblioteca (RF-01)
   */
  function create(formData) {
    const validation = validate(formData, null);
    if (!validation.valid) {
      return { success: false, errors: validation.errors };
    }

    const game = Store.addGame(formData);
    return { success: true, game };
  }

  /**
   * Atualiza um jogo existente (RF-03)
   */
  function update(id, formData) {
    const validation = validate(formData, id);
    if (!validation.valid) {
      return { success: false, errors: validation.errors };
    }

    const game = Store.updateGame(id, formData);
    if (!game) {
      return { success: false, errors: { general: 'Jogo nao encontrado.' } };
    }
    return { success: true, game };
  }

  /**
   * Remove um jogo da biblioteca (RF-03)
   */
  function remove(id) {
    // Para o jogo se estiver rodando
    const game = Store.getGameById(id);
    if (game && game.isPlaying) {
      Store.stopPlaying(id);
    }
    return Store.removeGame(id);
  }

  /**
   * Formata tempo de jogo para exibicao
   */
  function formatPlayTime(seconds) {
    if (!seconds || seconds <= 0) return '0s';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    }
    return `${secs}s`;
  }

  /**
   * Formata data para exibicao
   */
  function formatDate(isoString) {
    if (!isoString) return 'Nunca';
    const date = new Date(isoString);
    const now = new Date();
    const diff = now - date;

    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Agora';
    if (mins < 60) return `${mins}min atras`;

    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h atras`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d atras`;

    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  }

  /**
   * Retorna estatisticas gerais da biblioteca
   */
  function getStats() {
    const games = Store.getGames();
    const totalGames = games.length;
    const totalPlayTime = games.reduce((acc, g) => acc + g.totalPlayTime, 0);
    const totalSessions = games.reduce((acc, g) => acc + g.sessions.length, 0);
    const playingNow = games.filter(g => g.isPlaying).length;

    // Jogo mais jogado
    let mostPlayed = null;
    if (games.length > 0) {
      mostPlayed = games.reduce((max, g) => g.totalPlayTime > max.totalPlayTime ? g : max, games[0]);
    }

    // Generos
    const genres = {};
    games.forEach(g => {
      genres[g.genre] = (genres[g.genre] || 0) + 1;
    });

    // Tempo por jogo (top 7)
    const timeByGame = games
      .filter(g => g.totalPlayTime > 0)
      .sort((a, b) => b.totalPlayTime - a.totalPlayTime)
      .slice(0, 7);

    // Sessoes recentes
    const recentSessions = [];
    games.forEach(g => {
      g.sessions.forEach(s => {
        recentSessions.push({
          gameName: g.name,
          gameIcon: g.coverIcon,
          date: s.date,
          duration: s.duration
        });
      });
    });
    recentSessions.sort((a, b) => new Date(b.date) - new Date(a.date));

    return {
      totalGames,
      totalPlayTime,
      totalSessions,
      playingNow,
      mostPlayed,
      genres,
      timeByGame,
      recentSessions: recentSessions.slice(0, 15)
    };
  }

  // Icones de cover disponiveis
  const coverIcons = [
    '&#127918;', // controller
    '&#9876;',   // swords
    '&#128640;', // rocket
    '&#127919;', // dice
    '&#128163;', // bomb
    '&#9917;',   // soccer
    '&#127941;', // medal
    '&#128302;', // crystal ball
    '&#128126;', // alien
    '&#128165;', // explosion
    '&#9889;',   // lightning
    '&#128293;', // fire
    '&#127775;', // star
    '&#128081;', // crown
    '&#128142;', // gem
    '&#127752;', // rainbow
  ];

  return {
    validate,
    create,
    update,
    remove,
    formatPlayTime,
    formatDate,
    getStats,
    coverIcons
  };
})();
