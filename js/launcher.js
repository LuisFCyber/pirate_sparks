/* ============================================
   PIRATE SPARKS - Launcher (Execucao + Timer)
   ============================================ */

const Launcher = (() => {
  const timers = {};

  /**
   * Inicia a "execucao" de um jogo (RF-04)
   * Na versao web, simula o processo. Em Electron/Tauri, executaria o .exe real.
   * RN-04: Tempo so conta se o executavel estiver "ativo"
   */
  function launchGame(gameId) {
    const game = Store.getGameById(gameId);
    if (!game) return { success: false, error: 'Jogo nao encontrado.' };

    // RNF-05: Validacao de seguranca
    if (game.exePath && !game.exePath.toLowerCase().endsWith('.exe')) {
      return { success: false, error: 'Arquivo invalido. Apenas .exe sao permitidos.' };
    }

    // Ja esta jogando?
    if (game.isPlaying) {
      return { success: false, error: 'Este jogo ja esta em execucao.' };
    }

    // Inicia sessao no Store
    Store.startPlaying(gameId);

    // Inicia timer de atualizacao (RN-04 / RF-06)
    startTimer(gameId);

    return { success: true, game };
  }

  /**
   * Para a execucao de um jogo
   */
  function stopGame(gameId) {
    const game = Store.getGameById(gameId);
    if (!game || !game.isPlaying) {
      return { success: false, error: 'Jogo nao esta em execucao.' };
    }

    // Para timer
    stopTimer(gameId);

    // Registra sessao no Store
    const result = Store.stopPlaying(gameId);

    return { success: true, ...result };
  }

  /**
   * Timer interno para atualizar o cronometro visual (RF-06)
   */
  function startTimer(gameId) {
    if (timers[gameId]) clearInterval(timers[gameId]);

    timers[gameId] = setInterval(() => {
      const game = Store.getGameById(gameId);
      if (!game || !game.isPlaying) {
        stopTimer(gameId);
        return;
      }

      const elapsed = Math.floor((Date.now() - game.currentSessionStart) / 1000);
      const event = new CustomEvent('pirate:timer-tick', {
        detail: { gameId, elapsed, formatted: formatElapsed(elapsed) }
      });
      document.dispatchEvent(event);
    }, 1000);
  }

  function stopTimer(gameId) {
    if (timers[gameId]) {
      clearInterval(timers[gameId]);
      delete timers[gameId];
    }
  }

  /**
   * Formata tempo decorrido para exibicao
   */
  function formatElapsed(totalSeconds) {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    const pad = n => n.toString().padStart(2, '0');

    if (h > 0) {
      return `${pad(h)}:${pad(m)}:${pad(s)}`;
    }
    return `${pad(m)}:${pad(s)}`;
  }

  /**
   * Retorna o tempo de sessao atual de um jogo
   */
  function getCurrentSessionTime(gameId) {
    const game = Store.getGameById(gameId);
    if (!game || !game.isPlaying || !game.currentSessionStart) return 0;
    return Math.floor((Date.now() - game.currentSessionStart) / 1000);
  }

  /**
   * Para todos os jogos em execucao
   */
  function stopAll() {
    const playing = Store.getPlayingGames();
    const results = [];
    playing.forEach(g => {
      results.push(stopGame(g.id));
    });
    return results;
  }

  return {
    launchGame,
    stopGame,
    formatElapsed,
    getCurrentSessionTime,
    stopAll
  };
})();
