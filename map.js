/* ============================================================
   REINO DE AUREN — map.js
   Responsável por:
   1. Construir a grade de tiles da Cidade de Auren (40x40).
   2. Desenhar cada tipo de tile em pixel art procedural.
   3. Responder consultas de colisão ("esse retângulo bate
      em algum tile sólido?").
   ============================================================ */

class GameMap {

  constructor() {
    this.name = 'Cidade de Auren';
    this.cols = 40;                 // largura do mapa em tiles
    this.rows = 40;                 // altura do mapa em tiles
    this.tile = CONFIG.TILE_SIZE;   // atalho

    /* Tabela id → definição do tile (para checar "solid" rápido) */
    this.tileById = {};
    for (const key in CONFIG.TILES) {
      const t = CONFIG.TILES[key];
      this.tileById[t.id] = t;
    }

    /* Constrói a matriz do mapa */
    this.grid = this.buildCity();

    /* Pré-renderiza o mapa inteiro em um canvas offscreen.
       Assim, a cada frame só copiamos 1 imagem em vez de
       desenhar 1600 tiles — enorme ganho de desempenho. */
    this.cacheCanvas = document.createElement('canvas');
    this.cacheCanvas.width = this.cols * this.tile;
    this.cacheCanvas.height = this.rows * this.tile;
    this.renderToCache();

    /* Animação da água (2 quadros alternados) */
    this.waterTimer = 0;
    this.waterFrame = 0;
  }

  /* ------------------------------------------------------------
     CONSTRUÇÃO DA CIDADE
     Estratégia: começa tudo grama, depois "pinta" camadas:
     muralha → praça → ruas → casas → lago → árvores → detalhes.
     ------------------------------------------------------------ */
  buildCity() {
    const T = CONFIG.TILES;
    const g = [];

    /* 1. Base: tudo grama, com flores aleatórias */
    for (let y = 0; y < this.rows; y++) {
      const row = [];
      for (let x = 0; x < this.cols; x++) {
        row.push(Math.random() < 0.06 ? T.FLOWER.id : T.GRASS.id);
      }
      g.push(row);
    }

    /* Função auxiliar: preenche um retângulo com um tile */
    const rect = (x1, y1, x2, y2, id) => {
      for (let y = y1; y <= y2; y++)
        for (let x = x1; x <= x2; x++)
          if (y >= 0 && y < this.rows && x >= 0 && x < this.cols)
            g[y][x] = id;
    };

    /* 2. Muralha ao redor da cidade (borda do mapa) */
    rect(0, 0, this.cols - 1, 0, T.WALL.id);                    // topo
    rect(0, this.rows - 1, this.cols - 1, this.rows - 1, T.WALL.id); // base
    rect(0, 0, 0, this.rows - 1, T.WALL.id);                    // esquerda
    rect(this.cols - 1, 0, this.cols - 1, this.rows - 1, T.WALL.id); // direita

    /* Portões (aberturas na muralha) — futuros teleportes */
    rect(19, 0, 21, 0, T.PORTAL.id);                    // portão norte
    rect(19, this.rows - 1, 21, this.rows - 1, T.PORTAL.id); // portão sul

    /* 3. Praça central de pedra com fonte */
    rect(16, 16, 24, 24, T.STONE.id);
    rect(19, 19, 21, 21, T.FOUNTAIN.id);

    /* 4. Ruas principais em cruz ligando os portões à praça */
    rect(19, 1, 21, 15, T.PATH.id);    // rua norte
    rect(19, 25, 21, 38, T.PATH.id);   // rua sul
    rect(1, 19, 15, 21, T.PATH.id);    // rua oeste
    rect(25, 19, 38, 21, T.PATH.id);   // rua leste

    /* 5. Casas — cada casa: telhado (2 linhas) + corpo + porta.
          Função auxiliar para montar uma casa em (x, y). */
    const house = (x, y, w) => {
      rect(x, y, x + w - 1, y + 1, T.ROOF.id);         // telhado
      rect(x, y + 2, x + w - 1, y + 3, T.HOUSE.id);    // paredes
      const doorX = x + Math.floor(w / 2);
      g[y + 3][doorX] = T.DOOR.id;                     // porta central
    };

    house(5, 5, 5);     // casa noroeste
    house(30, 5, 5);    // casa nordeste
    house(5, 29, 5);    // casa sudoeste
    house(30, 29, 5);   // casa sudeste
    house(11, 10, 4);   // casa interna 1
    house(26, 10, 4);   // casa interna 2
    house(11, 27, 4);   // casa interna 3
    house(26, 27, 4);   // casa interna 4

    /* 6. Lago no canto sudeste, com margem de areia */
    rect(31, 33, 38, 38, T.SAND.id);
    rect(33, 34, 38, 38, T.WATER.id);

    /* 7. Bosque de árvores no canto noroeste */
    for (let i = 0; i < 22; i++) {
      const x = 2 + Math.floor(Math.random() * 8);
      const y = 24 + Math.floor(Math.random() * 12);
      if (g[y][x] === T.GRASS.id || g[y][x] === T.FLOWER.id) g[y][x] = T.TREE.id;
    }
    for (let i = 0; i < 14; i++) {
      const x = 2 + Math.floor(Math.random() * 10);
      const y = 2 + Math.floor(Math.random() * 2);
      if (g[y + 1] && (g[y + 1][x] === T.GRASS.id || g[y + 1][x] === T.FLOWER.id))
        g[y + 1][x] = T.TREE.id;
    }

    /* 8. Arbustos decorativos perto da praça */
    const bushes = [[15,15],[25,15],[15,25],[25,25]];
    bushes.forEach(([x, y]) => { g[y][x] = T.BUSH.id; });

    /* 9. Postes de luz nos cantos da praça */
    const lamps = [[17,17],[23,17],[17,23],[23,23]];
    lamps.forEach(([x, y]) => { g[y][x] = T.LAMP.id; });

    return g;
  }

  /* ------------------------------------------------------------
     COLISÃO
     Recebe um retângulo em coordenadas de mundo (pixels) e
     verifica se toca algum tile sólido.
     ------------------------------------------------------------ */
  isSolidAt(px, py) {
    const tx = Math.floor(px / this.tile);
    const ty = Math.floor(py / this.tile);
    /* Fora do mapa = sólido (impede sair do mundo) */
    if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return true;
    return this.tileById[this.grid[ty][tx]].solid;
  }

  rectCollides(x, y, w, h) {
    /* Checa os 4 cantos + centro das bordas do retângulo.
       Suficiente porque a caixa do jogador é menor que 1 tile. */
    return (
      this.isSolidAt(x,         y        ) ||
      this.isSolidAt(x + w,     y        ) ||
      this.isSolidAt(x,         y + h    ) ||
      this.isSolidAt(x + w,     y + h    ) ||
      this.isSolidAt(x + w / 2, y        ) ||
      this.isSolidAt(x + w / 2, y + h    )
    );
  }

  /* Dimensões totais do mapa em pixels (para limitar a câmera) */
  get pixelWidth()  { return this.cols * this.tile; }
  get pixelHeight() { return this.rows * this.tile; }

  /* ------------------------------------------------------------
     RENDERIZAÇÃO DOS TILES (pixel art procedural)
     Cada tile é desenhado com retângulos coloridos — nenhuma
     imagem externa é usada. Paleta definida em config.js.
     ------------------------------------------------------------ */
  renderToCache() {
    const ctx = this.cacheCanvas.getContext('2d');
    const s = this.tile;
    const P = CONFIG.PALETTE;
    const T = CONFIG.TILES;

    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const id = this.grid[y][x];
        const px = x * s, py = y * s;

        /* ---- fundo padrão: grama quadriculada sutil ---- */
        ctx.fillStyle = ((x + y) % 2 === 0) ? P.grass1 : P.grass2;
        ctx.fillRect(px, py, s, s);

        switch (id) {

          case T.GRASS.id:
            /* Tufos de grama (3 tracinhos verticais aleatórios) */
            ctx.fillStyle = 'rgba(255,255,255,0.07)';
            for (let i = 0; i < 3; i++) {
              const gx = px + 4 + ((x * 7 + i * 11 + y * 3) % (s - 8));
              const gy = py + 4 + ((y * 5 + i * 13 + x * 2) % (s - 10));
              ctx.fillRect(gx, gy, 2, 4);
            }
            break;

          case T.FLOWER.id: {
            /* Flor: 4 pétalas + miolo, cor pseudo-aleatória fixa */
            const c = P.flower[(x * 3 + y * 7) % P.flower.length];
            const fx = px + s / 2, fy = py + s / 2;
            ctx.fillStyle = c;
            ctx.fillRect(fx - 5, fy - 2, 4, 4);
            ctx.fillRect(fx + 1, fy - 2, 4, 4);
            ctx.fillRect(fx - 2, fy - 5, 4, 4);
            ctx.fillRect(fx - 2, fy + 1, 4, 4);
            ctx.fillStyle = '#ffcf3f';
            ctx.fillRect(fx - 2, fy - 2, 4, 4);
            break;
          }

          case T.PATH.id:
            ctx.fillStyle = ((x + y) % 2 === 0) ? P.path1 : P.path2;
            ctx.fillRect(px, py, s, s);
            /* Pedrinhas no caminho */
            ctx.fillStyle = 'rgba(0,0,0,0.10)';
            ctx.fillRect(px + ((x*13+y*7)%(s-6)) + 2, py + ((y*11+x*5)%(s-6)) + 2, 4, 3);
            break;

          case T.STONE.id:
            ctx.fillStyle = ((x + y) % 2 === 0) ? P.stone1 : P.stone2;
            ctx.fillRect(px, py, s, s);
            /* Rejunte das lajotas */
            ctx.strokeStyle = 'rgba(0,0,0,0.15)';
            ctx.strokeRect(px + .5, py + .5, s - 1, s - 1);
            break;

          case T.SAND.id:
            ctx.fillStyle = ((x + y) % 2 === 0) ? P.sand1 : P.sand2;
            ctx.fillRect(px, py, s, s);
            break;

          case T.WATER.id:
            /* Água base (a animação de brilho é feita no draw()) */
            ctx.fillStyle = ((x + y) % 2 === 0) ? P.water1 : P.water2;
            ctx.fillRect(px, py, s, s);
            break;

          case T.TREE.id: {
            /* Tronco + copa em dois tons */
            ctx.fillStyle = P.trunk;
            ctx.fillRect(px + s/2 - 3, py + s - 12, 6, 12);
            ctx.fillStyle = P.leaf2;
            ctx.fillRect(px + 3, py + 4, s - 6, s - 14);
            ctx.fillStyle = P.leaf1;
            ctx.fillRect(px + 6, py + 2, s - 12, s - 18);
            break;
          }

          case T.BUSH.id:
            ctx.fillStyle = P.bush;
            ctx.fillRect(px + 4, py + 10, s - 8, s - 14);
            ctx.fillRect(px + 8, py + 6, s - 16, s - 10);
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.fillRect(px + 8, py + 8, 4, 3);
            break;

          case T.WALL.id:
            /* Muralha: blocos de pedra empilhados */
            ctx.fillStyle = P.wall1;
            ctx.fillRect(px, py, s, s);
            ctx.fillStyle = P.wall2;
            ctx.fillRect(px, py + s/2, s/2, s/2);
            ctx.fillRect(px + s/2, py, s/2, s/2);
            ctx.strokeStyle = 'rgba(0,0,0,0.25)';
            ctx.strokeRect(px + .5, py + .5, s - 1, s - 1);
            break;

          case T.HOUSE.id:
            /* Parede da casa com textura de tábuas */
            ctx.fillStyle = P.houseW;
            ctx.fillRect(px, py, s, s);
            ctx.fillStyle = P.houseB;
            ctx.fillRect(px, py + s - 5, s, 5);
            ctx.fillRect(px, py + 8, s, 2);
            /* Janelinha em algumas paredes */
            if ((x + y) % 3 === 0) {
              ctx.fillStyle = '#5a7ab8';
              ctx.fillRect(px + s/2 - 5, py + 6, 10, 9);
              ctx.strokeStyle = P.houseB;
              ctx.strokeRect(px + s/2 - 5 + .5, py + 6.5, 10, 9);
            }
            break;

          case T.ROOF.id:
            /* Telhado em duas cores com "telhas" horizontais */
            ctx.fillStyle = ((y % 2) === 0) ? P.roof1 : P.roof2;
            ctx.fillRect(px, py, s, s);
            ctx.fillStyle = 'rgba(0,0,0,0.12)';
            ctx.fillRect(px, py + s - 3, s, 3);
            ctx.fillRect(px, py + s/2 - 1, s, 2);
            break;

          case T.DOOR.id:
            /* Parede + porta de madeira com maçaneta */
            ctx.fillStyle = P.houseW;
            ctx.fillRect(px, py, s, s);
            ctx.fillStyle = P.door;
            ctx.fillRect(px + 7, py + 6, s - 14, s - 6);
            ctx.fillStyle = '#d4af37';
            ctx.fillRect(px + s - 12, py + s/2 + 2, 3, 3);
            break;

          case T.FOUNTAIN.id:
            /* Base de pedra + água central */
            ctx.fillStyle = P.stone1;
            ctx.fillRect(px, py, s, s);
            ctx.fillStyle = P.stone2;
            ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
            ctx.fillStyle = P.water1;
            ctx.fillRect(px + 5, py + 5, s - 10, s - 10);
            ctx.fillStyle = P.waterFoam;
            ctx.fillRect(px + 9, py + 9, 5, 5);
            break;

          case T.LAMP.id: {
            /* Poste com luminária dourada */
            ctx.fillStyle = P.lampPost;
            ctx.fillRect(px + s/2 - 2, py + 8, 4, s - 8);
            ctx.fillStyle = P.lampGlow;
            ctx.fillRect(px + s/2 - 5, py + 2, 10, 9);
            ctx.strokeStyle = P.lampPost;
            ctx.strokeRect(px + s/2 - 5 + .5, py + 2.5, 10, 9);
            break;
          }

          case T.PORTAL.id:
            /* Piso de caminho + brilho arcano nas bordas */
            ctx.fillStyle = P.path1;
            ctx.fillRect(px, py, s, s);
            ctx.fillStyle = 'rgba(140, 120, 255, 0.35)';
            ctx.fillRect(px, py, s, 4);
            ctx.fillRect(px, py + s - 4, s, 4);
            break;
        }
      }
    }
  }

  /* ------------------------------------------------------------
     UPDATE — anima a água (alterna brilho a cada 0,6 s)
     ------------------------------------------------------------ */
  update(dt) {
    this.waterTimer += dt;
    if (this.waterTimer > 0.6) {
      this.waterTimer = 0;
      this.waterFrame = 1 - this.waterFrame;
    }
  }

  /* ------------------------------------------------------------
     DRAW — copia a área visível do cache para a tela
     e por cima desenha os reflexos animados da água.
     camX/camY: canto superior esquerdo da câmera (mundo).
     viewW/viewH: tamanho visível em pixels de mundo.
     ------------------------------------------------------------ */
  draw(ctx, camX, camY, viewW, viewH) {
    /* 1. Mapa base (uma única operação de cópia — rápido) */
    ctx.drawImage(
      this.cacheCanvas,
      camX, camY, viewW, viewH,   // recorte de origem
      0, 0, viewW, viewH          // destino na tela (já escalada)
    );

    /* 2. Reflexos animados da água (somente tiles visíveis) */
    const s = this.tile;
    const x0 = Math.max(0, Math.floor(camX / s));
    const y0 = Math.max(0, Math.floor(camY / s));
    const x1 = Math.min(this.cols - 1, Math.ceil((camX + viewW) / s));
    const y1 = Math.min(this.rows - 1, Math.ceil((camY + viewH) / s));

    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (this.grid[y][x] !== CONFIG.TILES.WATER.id) continue;
        /* Alterna a posição do brilho conforme o quadro */
        const off = ((x + y) % 2 === this.waterFrame) ? 6 : 18;
        ctx.fillRect(x * s - camX + off, y * s - camY + 10, 8, 2);
      }
    }
  }
}
