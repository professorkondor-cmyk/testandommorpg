/* ============================================================
   REINO DE AUREN — main.js
   Núcleo do jogo:
   - inicializa canvas, mapa, jogador e UI;
   - controla a câmera (segue o herói, limitada ao mapa);
   - roda o game loop com delta time (velocidade estável
     em qualquer FPS/aparelho).
   ============================================================ */

(function () {
  'use strict';

  /* ---------- Elementos e contexto ---------- */
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  /* ---------- Instâncias principais ---------- */
  let map, player, ui;

  /* ---------- Câmera ---------- */
  const camera = {
    x: 0,
    y: 0,
    /* Tamanho da área visível em pixels de MUNDO
       (tela dividida pelo zoom) */
    viewW: 0,
    viewH: 0,
    zoom: CONFIG.ZOOM_MOBILE,

    /* Centraliza no jogador, sem sair das bordas do mapa */
    follow(target, map) {
      let cx = target.x - this.viewW / 2;
      let cy = target.y - CONFIG.PLAYER.SPRITE_H / 2 - this.viewH / 2;

      /* Trava nos limites do mapa */
      cx = Math.max(0, Math.min(cx, map.pixelWidth  - this.viewW));
      cy = Math.max(0, Math.min(cy, map.pixelHeight - this.viewH));

      /* Arredonda para evitar "tremido" de subpixel */
      this.x = Math.round(cx);
      this.y = Math.round(cy);
    }
  };

  /* ============================================================
     REDIMENSIONAMENTO
     Ajusta o canvas ao tamanho da janela considerando o
     devicePixelRatio (nitidez em telas de alta densidade)
     e recalcula a área visível da câmera.
     ============================================================ */
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2); // limita a 2x (economia de GPU)
    const w = window.innerWidth;
    const h = window.innerHeight;

    canvas.width  = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width  = w + 'px';
    canvas.style.height = h + 'px';

    /* Zoom maior no desktop (tela grande vê mais longe) */
    camera.zoom = (w >= 900) ? CONFIG.ZOOM_DESKTOP : CONFIG.ZOOM_MOBILE;

    /* A escala total do desenho = zoom * dpr */
    camera.scale = camera.zoom * dpr;
    camera.viewW = canvas.width  / camera.scale;
    camera.viewH = canvas.height / camera.scale;

    /* Pixel art: nunca suavizar */
    ctx.imageSmoothingEnabled = false;
  }

  /* ============================================================
     GAME LOOP
     dt (delta time) = segundos desde o último frame.
     Assim o movimento é igual em celular fraco ou PC potente.
     ============================================================ */
  let lastTime = performance.now();

  function loop(now) {
    /* Limita dt a 50ms: se o app ficar em segundo plano e voltar,
       evita que o jogador "teleporte" pela física acumulada. */
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    /* ---------- UPDATE ---------- */
    const input = ui.getInput();
    player.update(dt, input.x, input.y);
    map.update(dt);
    camera.follow(player, map);
    ui.updateHUD();

    /* ---------- DRAW ---------- */
    ctx.setTransform(camera.scale, 0, 0, camera.scale, 0, 0);
    ctx.imageSmoothingEnabled = false;

    /* Fundo (aparece se o mapa for menor que a tela) */
    ctx.fillStyle = '#10101f';
    ctx.fillRect(0, 0, camera.viewW, camera.viewH);

    /* Mapa e jogador */
    map.draw(ctx, camera.x, camera.y, camera.viewW, camera.viewH);
    player.draw(ctx, camera.x, camera.y);

    requestAnimationFrame(loop);
  }

  /* ============================================================
     INICIALIZAÇÃO
     ============================================================ */
  function init() {
    map = new GameMap();
    player = new Player(map);
    ui = new UI(player);

    resize();
    window.addEventListener('resize', resize);
    /* No Android, orientationchange dispara antes do resize real */
    window.addEventListener('orientationchange', () => setTimeout(resize, 300));

    requestAnimationFrame(loop);
  }

  /* Espera o DOM estar pronto */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
