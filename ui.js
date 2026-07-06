/* ============================================================
   REINO DE AUREN — ui.js
   Camada de interface e entrada:
   - Joystick virtual (toque) com base que "nasce" onde o
     dedo encosta — padrão dos MMOs mobile;
   - Teclado (WASD + setas) para desktop;
   - Atualização das barras de HP/MP/EXP;
   - Painéis do menu inferior (placeholders nesta etapa).
   ============================================================ */

class UI {

  constructor(player) {
    this.player = player;

    /* ---------- Vetor de entrada unificado ----------
       Joystick e teclado escrevem aqui; o main.js só lê. */
    this.inputX = 0;
    this.inputY = 0;

    /* ---------- Estado interno do joystick ---------- */
    this.joyActive = false;
    this.joyTouchId = null;    // rastreia QUAL dedo controla o joystick
    this.joyCenterX = 0;       // centro da base (em pixels de tela)
    this.joyCenterY = 0;
    this.joyRadius = 55;       // alcance máximo da alavanca

    /* ---------- Teclas pressionadas ---------- */
    this.keys = {};

    /* ---------- Referências do DOM ---------- */
    this.el = {
      zone:   document.getElementById('joystick-zone'),
      base:   document.getElementById('joystick-base'),
      stick:  document.getElementById('joystick-stick'),
      hpFill: document.getElementById('hp-fill'),
      hpText: document.getElementById('hp-text'),
      mpFill: document.getElementById('mp-fill'),
      mpText: document.getElementById('mp-text'),
      xpFill: document.getElementById('xp-fill'),
      xpText: document.getElementById('xp-text'),
      name:   document.getElementById('hud-name'),
      level:  document.getElementById('hud-level'),
      mapName:  document.getElementById('hud-map-name'),
      overlay:  document.getElementById('panel-overlay'),
      panelTitle:   document.getElementById('panel-title'),
      panelContent: document.getElementById('panel-content'),
      panelClose:   document.getElementById('panel-close'),
      btnAttack:    document.getElementById('btn-attack'),
      avatar: document.getElementById('avatarCanvas')
    };

    this.bindJoystick();
    this.bindKeyboard();
    this.bindMenus();
    this.bindAttack();

    /* Desenha o retrato uma única vez */
    this.player.drawAvatar(this.el.avatar.getContext('2d'));
    this.el.name.textContent = this.player.name;
    this.el.mapName.textContent = 'Cidade de Auren';
  }

  /* ============================================================
     JOYSTICK VIRTUAL
     - touchstart na zona esquerda: posiciona a base ali;
     - touchmove: calcula o vetor (dx, dy) limitado ao raio;
     - touchend: zera tudo.
     Usamos touchId para não confundir com o dedo que aperta
     o botão de ataque ao mesmo tempo (multi-touch).
     ============================================================ */
  bindJoystick() {
    const zone = this.el.zone;

    zone.addEventListener('touchstart', (e) => {
      /* Já existe um dedo controlando? Ignora os demais. */
      if (this.joyActive) return;
      const t = e.changedTouches[0];
      this.joyActive = true;
      this.joyTouchId = t.identifier;

      /* Base do joystick nasce onde o dedo tocou */
      this.joyCenterX = t.clientX;
      this.joyCenterY = t.clientY;
      this.el.base.style.left = (t.clientX - 55) + 'px';
      this.el.base.style.top  = (t.clientY - 55) + 'px';
      this.el.base.style.bottom = 'auto';
      this.el.base.classList.add('active');
      e.preventDefault();
    }, { passive: false });

    zone.addEventListener('touchmove', (e) => {
      if (!this.joyActive) return;
      /* Procura o dedo certo entre todos os toques */
      for (const t of e.changedTouches) {
        if (t.identifier !== this.joyTouchId) continue;

        let dx = t.clientX - this.joyCenterX;
        let dy = t.clientY - this.joyCenterY;
        const dist = Math.hypot(dx, dy);

        /* Limita a alavanca ao raio da base */
        if (dist > this.joyRadius) {
          dx = dx / dist * this.joyRadius;
          dy = dy / dist * this.joyRadius;
        }

        /* Move a alavanca visualmente */
        this.el.stick.style.transform =
          `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;

        /* Converte para vetor -1..1 */
        this.inputX = dx / this.joyRadius;
        this.inputY = dy / this.joyRadius;
      }
      e.preventDefault();
    }, { passive: false });

    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== this.joyTouchId) continue;
        this.resetJoystick();
      }
    };
    zone.addEventListener('touchend', endJoy);
    zone.addEventListener('touchcancel', endJoy);
  }

  resetJoystick() {
    this.joyActive = false;
    this.joyTouchId = null;
    this.inputX = 0;
    this.inputY = 0;
    this.el.stick.style.transform = 'translate(-50%, -50%)';
    this.el.base.classList.remove('active');
    /* Base volta à posição padrão */
    this.el.base.style.left = '30px';
    this.el.base.style.top = 'auto';
    this.el.base.style.bottom = 'calc(90px + env(safe-area-inset-bottom))';
  }

  /* ============================================================
     TECLADO (desktop) — WASD e setas
     ============================================================ */
  bindKeyboard() {
    window.addEventListener('keydown', (e) => { this.keys[e.key.toLowerCase()] = true; });
    window.addEventListener('keyup',   (e) => { this.keys[e.key.toLowerCase()] = false; });
  }

  /* Lê o teclado e devolve um vetor; joystick tem prioridade. */
  getInput() {
    if (this.joyActive) return { x: this.inputX, y: this.inputY };

    let x = 0, y = 0;
    if (this.keys['a'] || this.keys['arrowleft'])  x -= 1;
    if (this.keys['d'] || this.keys['arrowright']) x += 1;
    if (this.keys['w'] || this.keys['arrowup'])    y -= 1;
    if (this.keys['s'] || this.keys['arrowdown'])  y += 1;
    return { x, y };
  }

  /* ============================================================
     BOTÃO DE ATAQUE — nesta etapa, só feedback visual.
     O combate real chega na etapa de combat.js.
     ============================================================ */
  bindAttack() {
    const press = (e) => {
      e.preventDefault();
      /* Efeito visual temporário no botão */
      this.el.btnAttack.style.filter = 'brightness(1.4)';
      setTimeout(() => { this.el.btnAttack.style.filter = ''; }, 120);
    };
    this.el.btnAttack.addEventListener('touchstart', press, { passive: false });
    this.el.btnAttack.addEventListener('mousedown', press);
  }

  /* ============================================================
     MENU INFERIOR — abre painéis placeholder
     ============================================================ */
  bindMenus() {
    const titles = {
      character: '👤 Personagem',
      inventory: '🎒 Inventário',
      quests:    '📜 Missões',
      map:       '🗺️ Mapa do Mundo',
      settings:  '⚙️ Opções'
    };

    document.querySelectorAll('.btn-menu').forEach(btn => {
      btn.addEventListener('click', () => {
        const panel = btn.dataset.panel;
        this.el.panelTitle.textContent = titles[panel] || 'Painel';
        this.el.panelContent.textContent =
          'Este recurso será liberado nas próximas etapas do desenvolvimento. ⚒️';
        this.el.overlay.classList.remove('hidden');
      });
    });

    this.el.panelClose.addEventListener('click', () => {
      this.el.overlay.classList.add('hidden');
    });
  }

  /* ============================================================
     ATUALIZAÇÃO DO HUD — chamada a cada frame pelo main.js
     (as barras só mexem no DOM quando o valor muda)
     ============================================================ */
  updateHUD() {
    const p = this.player;

    const hpPct = Math.round(p.hp / p.maxHp * 100);
    const mpPct = Math.round(p.mp / p.maxMp * 100);
    const xpPct = Math.round(p.exp / p.expNext * 100);

    /* Evita reescrever o DOM sem necessidade (desempenho) */
    if (this._hp !== p.hp) {
      this.el.hpFill.style.width = hpPct + '%';
      this.el.hpText.textContent = `${p.hp} / ${p.maxHp}`;
      this._hp = p.hp;
    }
    if (this._mp !== p.mp) {
      this.el.mpFill.style.width = mpPct + '%';
      this.el.mpText.textContent = `${p.mp} / ${p.maxMp}`;
      this._mp = p.mp;
    }
    if (this._exp !== p.exp) {
      this.el.xpFill.style.width = xpPct + '%';
      this.el.xpText.textContent = xpPct + '%';
      this._exp = p.exp;
    }
    if (this._level !== p.level) {
      this.el.level.textContent = 'Nv ' + p.level;
      this._level = p.level;
    }
  }
}
