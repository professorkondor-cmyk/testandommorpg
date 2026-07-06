/* ============================================================
   REINO DE AUREN — player.js
   O herói do jogador:
   - sprite pixel-art desenhado 100% por código (4 direções,
     2 quadros de caminhada + 1 parado por direção);
   - movimento com colisão por eixo (desliza nas paredes);
   - atributos básicos (HP/MP/EXP) que o HUD exibe.
   ============================================================ */

class Player {

  constructor(map) {
    this.map = map;

    /* ---------- Posição inicial: praça central ---------- */
    this.x = 20 * CONFIG.TILE_SIZE;   // coordenadas de MUNDO (pixels)
    this.y = 23 * CONFIG.TILE_SIZE;

    /* ---------- Caixa de colisão (apenas os pés) ---------- */
    this.w = CONFIG.PLAYER.WIDTH;
    this.h = CONFIG.PLAYER.HEIGHT;

    /* ---------- Estado de movimento ---------- */
    this.speed = CONFIG.PLAYER.SPEED;
    this.dir = CONFIG.DIR.DOWN;   // direção que o sprite olha
    this.moving = false;

    /* ---------- Animação ---------- */
    this.animTimer = 0;
    this.animFrame = 0;           // alterna 0 / 1 durante a caminhada

    /* ---------- Atributos (base para as próximas etapas) ---------- */
    this.name = 'Aventureiro';
    this.level = 1;
    this.hp = 100;   this.maxHp = 100;
    this.mp = 50;    this.maxMp = 50;
    this.exp = 0;    this.expNext = 100;

    /* ---------- Sprites pré-renderizados ----------
       Desenhamos cada quadro UMA vez em canvases pequenos.
       spriteCache[direção][quadro] = canvas pronto.
       quadro 0 = parado | 1 e 2 = passos da caminhada.   */
    this.spriteCache = [];
    this.buildSprites();
  }

  /* ------------------------------------------------------------
     CONSTRUÇÃO DO SPRITE (pixel art procedural)
     Um aventureiro original: cabelo castanho, túnica verde,
     calça marrom e botas. Nada copiado de outros jogos.
     ------------------------------------------------------------ */
  buildSprites() {
    const W = CONFIG.PLAYER.SPRITE_W;
    const H = CONFIG.PLAYER.SPRITE_H;

    /* Paleta do herói */
    const skin  = '#f0c8a0';
    const hair  = '#6e4a2a';
    const tunic = '#3f8a4f';
    const belt  = '#8a5a2a';
    const pants = '#5a4632';
    const boots = '#3a2a1a';
    const eye   = '#2a2a3a';

    for (let dir = 0; dir < 4; dir++) {
      this.spriteCache[dir] = [];

      for (let frame = 0; frame < 3; frame++) {
        const cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const c = cv.getContext('2d');

        /* Deslocamento das pernas conforme o quadro:
           frame 0 → juntas | 1 → esquerda à frente | 2 → direita à frente */
        const legOff = frame === 0 ? 0 : (frame === 1 ? 3 : -3);

        const cx = W / 2; // centro horizontal

        /* ---- Sombra oval sob os pés ---- */
        c.fillStyle = 'rgba(0,0,0,0.25)';
        c.beginPath();
        c.ellipse(cx, H - 2, 8, 3, 0, 0, Math.PI * 2);
        c.fill();

        /* ---- Pernas + botas ---- */
        c.fillStyle = pants;
        c.fillRect(cx - 6, H - 13, 5, 8 - Math.abs(legOff) / 2);
        c.fillRect(cx + 1, H - 13, 5, 8 - Math.abs(legOff) / 2);
        c.fillStyle = boots;
        c.fillRect(cx - 6 + (legOff > 0 ? 1 : 0), H - 6, 5, 4);
        c.fillRect(cx + 1 + (legOff < 0 ? -1 : 0), H - 6, 5, 4);

        /* ---- Corpo (túnica) ---- */
        c.fillStyle = tunic;
        c.fillRect(cx - 7, H - 22, 14, 10);
        /* Cinto */
        c.fillStyle = belt;
        c.fillRect(cx - 7, H - 14, 14, 2);
        /* Fivela dourada */
        c.fillStyle = '#d4af37';
        c.fillRect(cx - 1, H - 14, 3, 2);

        /* ---- Braços (balançam ao andar) ---- */
        c.fillStyle = tunic;
        const armSwing = frame === 0 ? 0 : (frame === 1 ? -2 : 2);
        if (dir === CONFIG.DIR.LEFT) {
          c.fillRect(cx - 9, H - 21 + armSwing, 3, 8);
        } else if (dir === CONFIG.DIR.RIGHT) {
          c.fillRect(cx + 6, H - 21 - armSwing, 3, 8);
        } else {
          c.fillRect(cx - 9, H - 21 + armSwing, 3, 8);
          c.fillRect(cx + 6, H - 21 - armSwing, 3, 8);
        }
        /* Mãos */
        c.fillStyle = skin;
        if (dir === CONFIG.DIR.LEFT) {
          c.fillRect(cx - 9, H - 14 + armSwing, 3, 3);
        } else if (dir === CONFIG.DIR.RIGHT) {
          c.fillRect(cx + 6, H - 14 - armSwing, 3, 3);
        } else {
          c.fillRect(cx - 9, H - 14 + armSwing, 3, 3);
          c.fillRect(cx + 6, H - 14 - armSwing, 3, 3);
        }

        /* ---- Cabeça ---- */
        c.fillStyle = skin;
        c.fillRect(cx - 6, H - 32, 12, 11);

        /* ---- Cabelo (formato muda com a direção) ---- */
        c.fillStyle = hair;
        c.fillRect(cx - 7, H - 34, 14, 5);            // topo
        if (dir === CONFIG.DIR.UP) {
          /* De costas: cabelo cobre a nuca inteira */
          c.fillRect(cx - 7, H - 34, 14, 10);
        } else if (dir === CONFIG.DIR.LEFT) {
          c.fillRect(cx + 3, H - 32, 4, 7);           // lateral direita visível
        } else if (dir === CONFIG.DIR.RIGHT) {
          c.fillRect(cx - 7, H - 32, 4, 7);           // lateral esquerda visível
        } else {
          c.fillRect(cx - 7, H - 32, 3, 6);           // franjas laterais
          c.fillRect(cx + 4, H - 32, 3, 6);
        }

        /* ---- Olhos (não aparecem quando está de costas) ---- */
        if (dir !== CONFIG.DIR.UP) {
          c.fillStyle = eye;
          if (dir === CONFIG.DIR.DOWN) {
            c.fillRect(cx - 4, H - 28, 2, 3);
            c.fillRect(cx + 2, H - 28, 2, 3);
          } else if (dir === CONFIG.DIR.LEFT) {
            c.fillRect(cx - 4, H - 28, 2, 3);
          } else {
            c.fillRect(cx + 2, H - 28, 2, 3);
          }
        }

        this.spriteCache[dir].push(cv);
      }
    }
  }

  /* ------------------------------------------------------------
     UPDATE — chamado a cada frame.
     inputX / inputY: vetor de movimento normalizado (-1 a 1),
     vindo do joystick ou do teclado.
     ------------------------------------------------------------ */
  update(dt, inputX, inputY) {

    const mag = Math.hypot(inputX, inputY);
    this.moving = mag > 0.15; // zona morta do joystick

    if (this.moving) {

      /* Normaliza para que diagonal não seja mais rápida */
      const nx = inputX / mag;
      const ny = inputY / mag;

      /* Direção do sprite = eixo dominante do movimento */
      if (Math.abs(nx) > Math.abs(ny)) {
        this.dir = nx > 0 ? CONFIG.DIR.RIGHT : CONFIG.DIR.LEFT;
      } else {
        this.dir = ny > 0 ? CONFIG.DIR.DOWN : CONFIG.DIR.UP;
      }

      /* Intensidade do joystick controla a velocidade (até 100%) */
      const spd = this.speed * Math.min(1, mag);

      /* ---- Movimento com colisão POR EIXO ----
         Testa X e Y separadamente: se bater na parede em um
         eixo, ainda desliza no outro. Sensação muito melhor. */
      const stepX = nx * spd * dt;
      const stepY = ny * spd * dt;

      /* Eixo X */
      if (!this.map.rectCollides(this.x + stepX - this.w / 2, this.y - this.h, this.w, this.h)) {
        this.x += stepX;
      }
      /* Eixo Y */
      if (!this.map.rectCollides(this.x - this.w / 2, this.y + stepY - this.h, this.w, this.h)) {
        this.y += stepY;
      }

      /* ---- Animação de caminhada (alterna passos) ---- */
      this.animTimer += dt;
      if (this.animTimer >= CONFIG.PLAYER.ANIM_SPEED) {
        this.animTimer = 0;
        this.animFrame = this.animFrame === 1 ? 2 : 1;
      }

    } else {
      /* Parado: quadro neutro */
      this.animFrame = 0;
      this.animTimer = 0;
    }
  }

  /* ------------------------------------------------------------
     DRAW — desenha o sprite na tela.
     camX/camY: posição da câmera (para converter mundo → tela).
     ------------------------------------------------------------ */
  draw(ctx, camX, camY) {
    const sprite = this.spriteCache[this.dir][this.animFrame];
    const sx = Math.round(this.x - CONFIG.PLAYER.SPRITE_W / 2 - camX);
    const sy = Math.round(this.y - CONFIG.PLAYER.SPRITE_H - camY);
    ctx.drawImage(sprite, sx, sy);

    /* Caixa de colisão para depuração */
    if (CONFIG.DEBUG) {
      ctx.strokeStyle = 'red';
      ctx.strokeRect(this.x - this.w / 2 - camX, this.y - this.h - camY, this.w, this.h);
    }
  }

  /* ------------------------------------------------------------
     Desenha o retrato do herói no HUD (só a cabeça, ampliada)
     ------------------------------------------------------------ */
  drawAvatar(ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 48, 48);
    const sprite = this.spriteCache[CONFIG.DIR.DOWN][0];
    /* Recorta a região da cabeça do sprite e amplia 3x */
    const headY = CONFIG.PLAYER.SPRITE_H - 34;
    ctx.drawImage(sprite, 4, headY, 18, 14, 3, 6, 42, 34);
  }
}
