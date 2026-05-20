/* ============================================
   PIRATE SPARKS - Hardware (Deteccao Real + Compat)
   Inspirado em: systemrequirementslab.com/cyri
   ============================================ */

const Hardware = (() => {
  // Specs detectadas da maquina (preenchido no init)
  let detectedSpecs = {
    cpu: 'Detectando...',
    cpuCores: 0,
    gpu: 'Detectando...',
    gpuVendor: '',
    ram: 0,
    os: '',
    screenRes: '',
    detected: false
  };

  // ---- DETECCAO AUTOMATICA VIA BROWSER APIs ----

  /**
   * Detecta hardware real do usuario usando APIs do navegador
   * - GPU: WebGL renderer string
   * - RAM: navigator.deviceMemory
   * - CPU cores: navigator.hardwareConcurrency
   * - OS: navigator.userAgentData ou userAgent
   * - Tela: screen.width x screen.height
   */
  async function detectHardware() {
    try {
      // GPU via WebGL
      const gpuInfo = detectGPU();
      detectedSpecs.gpu = gpuInfo.renderer || 'GPU nao detectada';
      detectedSpecs.gpuVendor = gpuInfo.vendor || '';

      // RAM via navigator.deviceMemory (Chrome/Edge)
      if (navigator.deviceMemory) {
        detectedSpecs.ram = navigator.deviceMemory;
      } else {
        // Fallback: estimativa baseada em plataforma
        detectedSpecs.ram = 8;
      }

      // CPU cores
      if (navigator.hardwareConcurrency) {
        detectedSpecs.cpuCores = navigator.hardwareConcurrency;
        detectedSpecs.cpu = estimateCPU(navigator.hardwareConcurrency);
      }

      // OS
      detectedSpecs.os = detectOS();

      // Resolucao
      detectedSpecs.screenRes = `${screen.width}x${screen.height}`;

      detectedSpecs.detected = true;

    } catch (e) {
      console.warn('[Hardware] Erro na deteccao:', e);
      detectedSpecs.detected = false;
    }

    return detectedSpecs;
  }

  /**
   * Detecta GPU via WebGL
   */
  function detectGPU() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

      if (!gl) return { renderer: 'WebGL nao suportado', vendor: '' };

      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        const vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
        const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);

        // Limpa strings como "ANGLE (NVIDIA GeForce RTX 3070 Direct3D11 vs_5_0...)"
        const cleanRenderer = cleanGPUString(renderer);

        return { renderer: cleanRenderer, vendor: vendor };
      }

      // Fallback sem debug info
      const renderer = gl.getParameter(gl.RENDERER);
      return { renderer: renderer, vendor: gl.getParameter(gl.VENDOR) };

    } catch (e) {
      return { renderer: 'Nao detectada', vendor: '' };
    }
  }

  /**
   * Limpa string de GPU do WebGL
   * Ex: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Direct3D11 vs_5_0 ps_5_0, D3D11)"
   *  -> "NVIDIA GeForce RTX 3070"
   */
  function cleanGPUString(raw) {
    if (!raw) return 'Desconhecida';

    // Remove "ANGLE (" wrapper
    let clean = raw.replace(/^ANGLE\s*\(/i, '').replace(/\)$/, '');

    // Tenta extrair o nome da GPU
    const patterns = [
      /NVIDIA\s+GeForce\s+[A-Z]+\s*\d+\s*(?:Ti|SUPER)?/i,
      /NVIDIA\s+GeForce\s+[A-Z]+\s*\d+/i,
      /AMD\s+Radeon\s+(?:RX\s+)?\d+\s*(?:XT)?/i,
      /Intel\s+(?:UHD|HD|Iris|Arc)\s+(?:Graphics\s*)?\d*/i,
      /GeForce\s+[A-Z]+\s*\d+\s*(?:Ti|SUPER)?/i,
      /Radeon\s+(?:RX\s+)?\d+\s*(?:XT)?/i,
    ];

    for (const pattern of patterns) {
      const match = clean.match(pattern);
      if (match) return match[0].trim();
    }

    // Se nao encontrou padrao, retorna sem lixo
    // Remove info de D3D/API
    clean = clean.replace(/Direct3D\d+\s*/gi, '');
    clean = clean.replace(/vs_\d+_\d+/gi, '');
    clean = clean.replace(/ps_\d+_\d+/gi, '');
    clean = clean.replace(/D3D\d+/gi, '');
    clean = clean.replace(/OpenGL/gi, '');
    clean = clean.replace(/,\s*,/g, ',');
    clean = clean.replace(/,\s*$/g, '');

    // Pega o trecho mais relevante (depois da primeira virgula geralmente)
    const parts = clean.split(',').map(s => s.trim()).filter(s => s.length > 3);
    return parts.length > 1 ? parts[1] : parts[0] || raw;
  }

  /**
   * Estima modelo de CPU baseado em numero de cores
   */
  function estimateCPU(cores) {
    if (cores >= 16) return `Processador ${cores} nucleos (Alto desempenho)`;
    if (cores >= 12) return `Processador ${cores} nucleos (Desempenho)`;
    if (cores >= 8) return `Processador ${cores} nucleos (Intermediario+)`;
    if (cores >= 6) return `Processador ${cores} nucleos (Intermediario)`;
    if (cores >= 4) return `Processador ${cores} nucleos (Basico)`;
    return `Processador ${cores} nucleos (Entrada)`;
  }

  /**
   * Detecta sistema operacional
   */
  function detectOS() {
    // Modern API
    if (navigator.userAgentData && navigator.userAgentData.platform) {
      const p = navigator.userAgentData.platform;
      if (p === 'Windows') return 'Windows';
      if (p === 'macOS') return 'macOS';
      if (p === 'Linux') return 'Linux';
      return p;
    }

    // Fallback
    const ua = navigator.userAgent;
    if (ua.includes('Windows NT 10')) return 'Windows 10/11';
    if (ua.includes('Windows NT')) return 'Windows';
    if (ua.includes('Mac OS')) return 'macOS';
    if (ua.includes('Linux')) return 'Linux';
    return 'Desconhecido';
  }

  // ---- BANCO DE DADOS DE REQUISITOS DE JOGOS ----
  // Inspirado no CYRI: banco embutido com jogos populares

  const gameRequirementsDB = {
    'grand theft auto v': {
      minimum: { cpu: 'Intel Core i5-3470', gpu: 'NVIDIA GTX 660', ram: 8 },
      recommended: { cpu: 'Intel Core i7-3770', gpu: 'NVIDIA GTX 770', ram: 8 }
    },
    'gta v': {
      minimum: { cpu: 'Intel Core i5-3470', gpu: 'NVIDIA GTX 660', ram: 8 },
      recommended: { cpu: 'Intel Core i7-3770', gpu: 'NVIDIA GTX 770', ram: 8 }
    },
    'red dead redemption 2': {
      minimum: { cpu: 'Intel Core i5-2500K', gpu: 'NVIDIA GTX 770', ram: 8 },
      recommended: { cpu: 'Intel Core i7-4770K', gpu: 'NVIDIA GTX 1060', ram: 12 }
    },
    'cyberpunk 2077': {
      minimum: { cpu: 'Intel Core i5-3570K', gpu: 'NVIDIA GTX 970', ram: 8 },
      recommended: { cpu: 'Intel Core i7-6700', gpu: 'NVIDIA RTX 2060', ram: 16 }
    },
    'elden ring': {
      minimum: { cpu: 'Intel Core i5-8400', gpu: 'NVIDIA GTX 1060', ram: 12 },
      recommended: { cpu: 'Intel Core i7-8700K', gpu: 'NVIDIA GTX 1070', ram: 16 }
    },
    'valorant': {
      minimum: { cpu: 'Intel Core i3-4150', gpu: 'Intel HD 4000', ram: 4 },
      recommended: { cpu: 'Intel Core i5-9400F', gpu: 'NVIDIA GTX 1050 Ti', ram: 8 }
    },
    'fortnite': {
      minimum: { cpu: 'Intel Core i3-3225', gpu: 'Intel HD 4000', ram: 4 },
      recommended: { cpu: 'Intel Core i5-7300U', gpu: 'NVIDIA GTX 960', ram: 8 }
    },
    'minecraft': {
      minimum: { cpu: 'Intel Core i3-3210', gpu: 'NVIDIA GeForce 400', ram: 4 },
      recommended: { cpu: 'Intel Core i5-4690', gpu: 'NVIDIA GeForce 700', ram: 8 }
    },
    'counter-strike 2': {
      minimum: { cpu: 'Intel Core i5-2500K', gpu: 'NVIDIA GTX 660', ram: 8 },
      recommended: { cpu: 'Intel Core i7-4770', gpu: 'NVIDIA GTX 1060', ram: 16 }
    },
    'cs2': {
      minimum: { cpu: 'Intel Core i5-2500K', gpu: 'NVIDIA GTX 660', ram: 8 },
      recommended: { cpu: 'Intel Core i7-4770', gpu: 'NVIDIA GTX 1060', ram: 16 }
    },
    'hogwarts legacy': {
      minimum: { cpu: 'Intel Core i5-6600', gpu: 'NVIDIA GTX 960', ram: 16 },
      recommended: { cpu: 'Intel Core i7-8700', gpu: 'NVIDIA RTX 2080', ram: 16 }
    },
    'god of war': {
      minimum: { cpu: 'Intel Core i5-2500K', gpu: 'NVIDIA GTX 960', ram: 8 },
      recommended: { cpu: 'Intel Core i5-6600K', gpu: 'NVIDIA GTX 1060', ram: 8 }
    },
    'call of duty warzone': {
      minimum: { cpu: 'Intel Core i5-6600K', gpu: 'NVIDIA GTX 1060', ram: 12 },
      recommended: { cpu: 'Intel Core i7-8700K', gpu: 'NVIDIA RTX 3060', ram: 16 }
    },
    'the last of us part 1': {
      minimum: { cpu: 'AMD Ryzen 5 1500X', gpu: 'NVIDIA GTX 1070', ram: 16 },
      recommended: { cpu: 'AMD Ryzen 7 3700X', gpu: 'NVIDIA RTX 3080', ram: 32 }
    },
    'forza horizon 5': {
      minimum: { cpu: 'Intel Core i5-4460', gpu: 'NVIDIA GTX 970', ram: 8 },
      recommended: { cpu: 'Intel Core i5-8400', gpu: 'NVIDIA RTX 2070', ram: 16 }
    },
    "baldur's gate 3": {
      minimum: { cpu: 'Intel Core i5-4690', gpu: 'NVIDIA GTX 970', ram: 8 },
      recommended: { cpu: 'Intel Core i7-8700K', gpu: 'NVIDIA RTX 2060', ram: 16 }
    },
    'baldurs gate 3': {
      minimum: { cpu: 'Intel Core i5-4690', gpu: 'NVIDIA GTX 970', ram: 8 },
      recommended: { cpu: 'Intel Core i7-8700K', gpu: 'NVIDIA RTX 2060', ram: 16 }
    },
    'league of legends': {
      minimum: { cpu: 'Intel Core i3-530', gpu: 'NVIDIA GeForce 9600GT', ram: 4 },
      recommended: { cpu: 'Intel Core i5-3300', gpu: 'NVIDIA GeForce 560', ram: 4 }
    },
    'lol': {
      minimum: { cpu: 'Intel Core i3-530', gpu: 'NVIDIA GeForce 9600GT', ram: 4 },
      recommended: { cpu: 'Intel Core i5-3300', gpu: 'NVIDIA GeForce 560', ram: 4 }
    },
    'the witcher 3': {
      minimum: { cpu: 'Intel Core i5-2500K', gpu: 'NVIDIA GTX 660', ram: 6 },
      recommended: { cpu: 'Intel Core i7-3770', gpu: 'NVIDIA GTX 770', ram: 8 }
    },
    'genshin impact': {
      minimum: { cpu: 'Intel Core i5', gpu: 'NVIDIA GT 1030', ram: 8 },
      recommended: { cpu: 'Intel Core i7', gpu: 'NVIDIA GTX 1060', ram: 16 }
    },
    'helldivers 2': {
      minimum: { cpu: 'Intel Core i7-4790K', gpu: 'NVIDIA GTX 1050 Ti', ram: 8 },
      recommended: { cpu: 'Intel Core i7-9700K', gpu: 'NVIDIA RTX 2060', ram: 16 }
    },
    'apex legends': {
      minimum: { cpu: 'Intel Core i3-6300', gpu: 'NVIDIA GTX 640', ram: 6 },
      recommended: { cpu: 'Intel Core i5-3570K', gpu: 'NVIDIA GTX 970', ram: 8 }
    },
    'roblox': {
      minimum: { cpu: 'Intel Pentium 4', gpu: 'Intel HD Graphics', ram: 2 },
      recommended: { cpu: 'Intel Core i5', gpu: 'NVIDIA GTX 660', ram: 8 }
    },
    'among us': {
      minimum: { cpu: 'Intel Core 2 Duo', gpu: 'Intel HD Graphics', ram: 1 },
      recommended: { cpu: 'Intel Core i3', gpu: 'NVIDIA GT 730', ram: 4 }
    },
    'destiny 2': {
      minimum: { cpu: 'Intel Core i5-2400', gpu: 'NVIDIA GTX 660', ram: 6 },
      recommended: { cpu: 'Intel Core i5-7400', gpu: 'NVIDIA GTX 1060', ram: 8 }
    },
    'overwatch 2': {
      minimum: { cpu: 'Intel Core i3', gpu: 'NVIDIA GTX 600', ram: 6 },
      recommended: { cpu: 'Intel Core i7', gpu: 'NVIDIA GTX 1060', ram: 8 }
    },
    'rust': {
      minimum: { cpu: 'Intel Core i7-3770', gpu: 'NVIDIA GTX 670', ram: 10 },
      recommended: { cpu: 'Intel Core i7-4790K', gpu: 'NVIDIA GTX 980', ram: 16 }
    },
    'ark survival evolved': {
      minimum: { cpu: 'Intel Core i5-2400', gpu: 'NVIDIA GTX 670', ram: 8 },
      recommended: { cpu: 'Intel Core i5-4670K', gpu: 'NVIDIA GTX 970', ram: 16 }
    },
    'palworld': {
      minimum: { cpu: 'Intel Core i5-3570K', gpu: 'NVIDIA GTX 1050', ram: 16 },
      recommended: { cpu: 'Intel Core i9-9900K', gpu: 'NVIDIA RTX 2070', ram: 32 }
    },
    'spider-man remastered': {
      minimum: { cpu: 'Intel Core i3-4160', gpu: 'NVIDIA GTX 950', ram: 8 },
      recommended: { cpu: 'Intel Core i5-4670', gpu: 'NVIDIA GTX 1060', ram: 16 }
    },
    'resident evil 4': {
      minimum: { cpu: 'AMD Ryzen 3 1200', gpu: 'NVIDIA GTX 1050 Ti', ram: 8 },
      recommended: { cpu: 'AMD Ryzen 5 3600', gpu: 'NVIDIA RTX 2060', ram: 16 }
    },
    'diablo iv': {
      minimum: { cpu: 'Intel Core i5-4670K', gpu: 'NVIDIA GTX 970', ram: 8 },
      recommended: { cpu: 'Intel Core i7-8700K', gpu: 'NVIDIA RTX 2060', ram: 16 }
    },
    'diablo 4': {
      minimum: { cpu: 'Intel Core i5-4670K', gpu: 'NVIDIA GTX 970', ram: 8 },
      recommended: { cpu: 'Intel Core i7-8700K', gpu: 'NVIDIA RTX 2060', ram: 16 }
    },
    'starfield': {
      minimum: { cpu: 'AMD Ryzen 5 2600X', gpu: 'NVIDIA GTX 1070', ram: 16 },
      recommended: { cpu: 'AMD Ryzen 5 3600X', gpu: 'NVIDIA RTX 2080', ram: 16 }
    },
    'sea of thieves': {
      minimum: { cpu: 'Intel Core i5', gpu: 'NVIDIA GTX 770', ram: 8 },
      recommended: { cpu: 'Intel Core i7', gpu: 'NVIDIA GTX 1080', ram: 16 }
    },
    'dead space': {
      minimum: { cpu: 'AMD Ryzen 5 2600X', gpu: 'NVIDIA GTX 1070', ram: 16 },
      recommended: { cpu: 'Intel Core i5-11600K', gpu: 'NVIDIA RTX 2070', ram: 16 }
    },
    'fifa 24': {
      minimum: { cpu: 'Intel Core i5-6600K', gpu: 'NVIDIA GTX 1050 Ti', ram: 8 },
      recommended: { cpu: 'Intel Core i7-6700', gpu: 'NVIDIA GTX 1660', ram: 12 }
    },
    'ea fc 25': {
      minimum: { cpu: 'Intel Core i5-6600K', gpu: 'NVIDIA GTX 1050 Ti', ram: 8 },
      recommended: { cpu: 'Intel Core i7-6700', gpu: 'NVIDIA GTX 1660', ram: 12 }
    },
    'no mans sky': {
      minimum: { cpu: 'Intel Core i3', gpu: 'NVIDIA GTX 480', ram: 8 },
      recommended: { cpu: 'Intel Core i5-8400', gpu: 'NVIDIA GTX 1060', ram: 16 }
    },
    'hades': {
      minimum: { cpu: 'Intel Core 2 Duo', gpu: 'Intel HD 5500', ram: 4 },
      recommended: { cpu: 'Intel Core i5', gpu: 'NVIDIA GTX 950', ram: 8 }
    },
    'stardew valley': {
      minimum: { cpu: 'Intel Core 2 Duo', gpu: 'Intel HD 3000', ram: 2 },
      recommended: { cpu: 'Intel Core i5', gpu: 'NVIDIA GTX 650', ram: 4 }
    },
    'hollow knight': {
      minimum: { cpu: 'Intel Core 2 Duo', gpu: 'Intel HD 4000', ram: 4 },
      recommended: { cpu: 'Intel Core i5', gpu: 'NVIDIA GTX 660', ram: 8 }
    },
    'terraria': {
      minimum: { cpu: 'Intel Core 2 Duo', gpu: 'Intel HD 3000', ram: 2 },
      recommended: { cpu: 'Intel Core i5', gpu: 'NVIDIA GTX 660', ram: 4 }
    },
    'dark souls 3': {
      minimum: { cpu: 'Intel Core i3-2100', gpu: 'NVIDIA GTX 750 Ti', ram: 4 },
      recommended: { cpu: 'Intel Core i7-3770', gpu: 'NVIDIA GTX 970', ram: 8 }
    },
    'sekiro': {
      minimum: { cpu: 'Intel Core i3-2100', gpu: 'NVIDIA GTX 760', ram: 4 },
      recommended: { cpu: 'Intel Core i5-2500K', gpu: 'NVIDIA GTX 970', ram: 8 }
    },
    'horizon zero dawn': {
      minimum: { cpu: 'Intel Core i5-2500K', gpu: 'NVIDIA GTX 780', ram: 8 },
      recommended: { cpu: 'Intel Core i7-4770K', gpu: 'NVIDIA GTX 1060', ram: 16 }
    },
    'it takes two': {
      minimum: { cpu: 'Intel Core i3-2100T', gpu: 'NVIDIA GTX 660', ram: 8 },
      recommended: { cpu: 'Intel Core i5-3570K', gpu: 'NVIDIA GTX 980', ram: 16 }
    },
    'dying light 2': {
      minimum: { cpu: 'Intel Core i3-9100', gpu: 'NVIDIA GTX 1050 Ti', ram: 8 },
      recommended: { cpu: 'AMD Ryzen 5 3600', gpu: 'NVIDIA RTX 2060', ram: 16 }
    }
  };

  /**
   * Busca requisitos de um jogo no banco de dados
   */
  function lookupGameRequirements(gameName) {
    if (!gameName) return null;
    const key = gameName.toLowerCase().trim();

    // Busca exata
    if (gameRequirementsDB[key]) return gameRequirementsDB[key];

    // Busca parcial
    for (const [dbKey, reqs] of Object.entries(gameRequirementsDB)) {
      if (key.includes(dbKey) || dbKey.includes(key)) {
        return reqs;
      }
    }

    return null;
  }

  /**
   * Retorna sugestoes de jogos conforme o usuario digita
   */
  function suggestGames(partial) {
    if (!partial || partial.length < 2) return [];
    const lower = partial.toLowerCase().trim();

    const seen = new Set();
    const results = [];

    for (const key of Object.keys(gameRequirementsDB)) {
      if (key.includes(lower) || lower.includes(key)) {
        // Evita duplicatas (aliases como 'cs2' e 'counter-strike 2')
        const reqs = JSON.stringify(gameRequirementsDB[key]);
        if (!seen.has(reqs)) {
          seen.add(reqs);
          // Capitaliza o nome
          const name = key.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          results.push({ name, key, ...gameRequirementsDB[key] });
        }
      }
    }

    return results.slice(0, 6);
  }

  // ---- SISTEMA DE PONTUACAO PARA COMPARACAO ----

  // Ranking numerico de GPUs (mais preciso)
  const gpuScores = {
    'intel hd graphics': 5, 'intel hd 3000': 6, 'intel hd 4000': 8,
    'intel hd 4600': 10, 'intel hd 5500': 12, 'intel uhd 630': 15,
    'intel iris': 14, 'intel arc a770': 60,
    'geforce 400': 8, 'geforce 9600': 10,
    'gt 730': 12, 'gt 1030': 18,
    'gtx 480': 18, 'gtx 560': 20, 'gtx 640': 15, 'gtx 650': 18,
    'gtx 660': 25, 'gtx 750 ti': 28, 'gtx 760': 28,
    'gtx 770': 32, 'gtx 780': 35,
    'gtx 950': 30, 'gtx 960': 32, 'gtx 970': 40, 'gtx 980': 45,
    'gtx 1050': 30, 'gtx 1050 ti': 34, 'gtx 1060': 42, 'gtx 1070': 52,
    'gtx 1080': 58, 'gtx 1080 ti': 65,
    'gtx 1650': 34, 'gtx 1660': 40, 'gtx 1660 super': 43, 'gtx 1660 ti': 45,
    'rtx 2060': 50, 'rtx 2070': 60, 'rtx 2080': 70, 'rtx 2080 ti': 75,
    'rtx 3060': 55, 'rtx 3060 ti': 62, 'rtx 3070': 68,
    'rtx 3070 ti': 72, 'rtx 3080': 80, 'rtx 3080 ti': 83, 'rtx 3090': 88,
    'rtx 4060': 58, 'rtx 4060 ti': 65, 'rtx 4070': 72,
    'rtx 4070 ti': 78, 'rtx 4080': 85, 'rtx 4090': 95,
    'radeon rx 580': 35, 'radeon rx 5700': 55, 'radeon rx 5700 xt': 58,
    'radeon rx 6600': 48, 'radeon rx 6700': 58, 'radeon rx 6700 xt': 62,
    'radeon rx 6800': 70, 'radeon rx 6800 xt': 75, 'radeon rx 6900 xt': 80,
    'radeon rx 7900 xt': 85, 'radeon rx 7900 xtx': 90,
  };

  function getGPUScore(gpuName) {
    if (!gpuName) return 0;
    const lower = gpuName.toLowerCase().trim();

    // Exata
    if (gpuScores[lower] !== undefined) return gpuScores[lower];

    // Parcial - pega o match mais especifico
    let best = null;
    let bestLen = 0;
    for (const [key, score] of Object.entries(gpuScores)) {
      if (lower.includes(key) || key.includes(lower)) {
        if (key.length > bestLen) {
          bestLen = key.length;
          best = score;
        }
      }
    }
    return best || 0;
  }

  /**
   * Compara hardware detectado vs requisitos do jogo
   * Retorna diagnostico detalhado
   */
  function checkCompatibility(requirements) {
    if (!requirements) {
      return { overall: 'unknown', gpu: 'unknown', ram: 'unknown', cpu: 'unknown', details: {} };
    }

    const result = { gpu: 'unknown', ram: 'unknown', cpu: 'unknown', details: {} };

    // GPU
    if (requirements.gpu) {
      const myGpuScore = getGPUScore(detectedSpecs.gpu);
      const reqGpuScore = getGPUScore(requirements.gpu);

      result.details.myGpu = detectedSpecs.gpu;
      result.details.reqGpu = requirements.gpu;
      result.details.myGpuScore = myGpuScore;
      result.details.reqGpuScore = reqGpuScore;

      if (myGpuScore === 0 || reqGpuScore === 0) {
        result.gpu = 'unknown';
      } else if (myGpuScore >= reqGpuScore) {
        result.gpu = 'pass';
      } else if (myGpuScore >= reqGpuScore * 0.8) {
        result.gpu = 'warning';
      } else {
        result.gpu = 'fail';
      }
    }

    // RAM
    if (requirements.ram && requirements.ram > 0) {
      result.details.myRam = detectedSpecs.ram;
      result.details.reqRam = requirements.ram;

      if (detectedSpecs.ram >= requirements.ram) {
        result.ram = 'pass';
      } else if (detectedSpecs.ram >= requirements.ram * 0.75) {
        result.ram = 'warning';
      } else {
        result.ram = 'fail';
      }
    }

    // CPU (estimativa baseada em cores)
    if (requirements.cpu) {
      result.details.myCpu = detectedSpecs.cpu;
      result.details.reqCpu = requirements.cpu;
      result.details.myCores = detectedSpecs.cpuCores;

      // Estimativa simples: se tem 8+ cores, atende maioria
      const reqCores = estimateRequiredCores(requirements.cpu);
      if (detectedSpecs.cpuCores >= reqCores) {
        result.cpu = 'pass';
      } else if (detectedSpecs.cpuCores >= reqCores * 0.75) {
        result.cpu = 'warning';
      } else {
        result.cpu = 'fail';
      }
    }

    // Overall
    const statuses = [result.gpu, result.ram, result.cpu].filter(s => s !== 'unknown');
    if (statuses.length === 0) {
      result.overall = 'unknown';
    } else if (statuses.includes('fail')) {
      result.overall = 'incompatible';
    } else if (statuses.includes('warning')) {
      result.overall = 'warning';
    } else {
      result.overall = 'compatible';
    }

    return result;
  }

  /**
   * Estima nucleos necessarios a partir do nome da CPU
   */
  function estimateRequiredCores(cpuName) {
    if (!cpuName) return 4;
    const lower = cpuName.toLowerCase();
    if (lower.includes('i9') || lower.includes('ryzen 9')) return 12;
    if (lower.includes('i7') || lower.includes('ryzen 7')) return 8;
    if (lower.includes('i5') || lower.includes('ryzen 5')) return 6;
    if (lower.includes('i3') || lower.includes('ryzen 3')) return 4;
    if (lower.includes('pentium') || lower.includes('core 2 duo')) return 2;
    return 4;
  }

  function getMySpecs() {
    return { ...detectedSpecs };
  }

  function getCompatBadgeHTML(overall) {
    const map = {
      compatible: { cls: 'badge--compatible', icon: '&#10003;', text: 'Roda Liso' },
      warning: { cls: 'badge--warning', icon: '&#9888;', text: 'Roda Medio' },
      incompatible: { cls: 'badge--incompatible', icon: '&#10007;', text: 'Nao Roda' },
      unknown: { cls: 'badge--unknown', icon: '?', text: 'N/A' }
    };
    const info = map[overall] || map.unknown;
    return `<span class="badge ${info.cls}">${info.icon} ${info.text}</span>`;
  }

  function getGameCount() {
    const seen = new Set();
    for (const [, reqs] of Object.entries(gameRequirementsDB)) {
      seen.add(JSON.stringify(reqs));
    }
    return seen.size;
  }

  return {
    detectHardware,
    getMySpecs,
    checkCompatibility,
    getCompatBadgeHTML,
    lookupGameRequirements,
    suggestGames,
    getGameCount
  };
})();
