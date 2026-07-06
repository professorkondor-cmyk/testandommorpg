/* ============================================================
   REINO DE AUREN — config.js
   Constantes globais do jogo. Tudo que é "número mágico"
   fica centralizado aqui para facilitar o balanceamento.
   ============================================================ */

const CONFIG = {

  /* ---------- Renderização ---------- */
  TILE_SIZE: 32,        // tamanho de cada tile do mapa, em pixels "de mundo"
  ZOOM_MOBILE: 2.2,     // fator de zoom em telas pequenas (aproxima a câmera)
  ZOOM_DESKTOP: 2.6,    // fator de zoom em telas grandes
  FPS_TARGET: 60,       // apenas referência; usamos requestAnimationFrame

  /* ---------- Jogador ---------- */
  PLAYER: {
    SPEED: 130,             // velocidade de movimento em pixels/segundo
    WIDTH: 20,              // caixa de colisão (menor que o sprite p/ passar em portas)
    HEIGHT: 14,             // colisão só nos "pés" — efeito de profundidade 2D
    SPRITE_W: 26,           // largura visual do sprite
    SPRITE_H: 34,           // altura visual do sprite
    ANIM_SPEED: 0.14        // segundos por quadro da animação de caminhada
  },

  /* ---------- Direções (usadas por jogador, NPCs e monstros) ---------- */
  DIR: {
    DOWN: 0,
    LEFT: 1,
    RIGHT: 2,
    UP: 3
  },

  /* ---------- Tipos de tile ----------
     Cada número no mapa corresponde a um destes tipos.
     "solid" indica se o tile bloqueia o movimento.      */
  TILES: {
    GRASS:      { id: 0,  solid: false }, // grama comum
    PATH:       { id: 1,  solid: false }, // caminho de terra
    STONE:      { id: 2,  solid: false }, // piso de pedra (praça)
    WATER:      { id: 3,  solid: true  }, // água — bloqueia
    TREE:       { id: 4,  solid: true  }, // árvore — bloqueia
    WALL:       { id: 5,  solid: true  }, // muralha da cidade
    HOUSE:      { id: 6,  solid: true  }, // corpo da casa
    ROOF:       { id: 7,  solid: true  }, // telhado (parte de cima da casa)
    DOOR:       { id: 8,  solid: true  }, // porta (interativa no futuro)
    FLOWER:     { id: 9,  solid: false }, // grama com flores (decoração)
    BUSH:       { id: 10, solid: true  }, // arbusto — bloqueia
    SAND:       { id: 11, solid: false }, // areia (margem da água)
    FOUNTAIN:   { id: 12, solid: true  }, // fonte central da praça
    LAMP:       { id: 13, solid: true  }, // poste de luz
    PORTAL:     { id: 14, solid: false }  // saída p/ outro mapa (Etapa de teleporte)
  },

  /* ---------- Cores da paleta pixel-art ----------
     Paleta própria "Auren": tons de fantasia acolhedora. */
  PALETTE: {
    grass1:  '#5da44a',  grass2:  '#529441',
    path1:   '#c8a06a',  path2:   '#b8905c',
    stone1:  '#9a9aae',  stone2:  '#8a8a9e',
    water1:  '#3f6fc9',  water2:  '#3563b8',  waterFoam: '#7fa8e8',
    trunk:   '#7a5230',  leaf1:   '#3c7a33',  leaf2:   '#2f632a',
    wall1:   '#7d7d92',  wall2:   '#6b6b80',
    houseW:  '#e8d9b8',  houseB:  '#c9b896',
    roof1:   '#c05a4a',  roof2:   '#a84838',
    door:    '#6e4a2a',
    flower:  ['#ffd9e8', '#fff3b8', '#d9c8ff'],
    bush:    '#4a8a3f',
    sand1:   '#e8d9a8',  sand2:   '#d9c890',
    lampPost:'#4a4a5c',  lampGlow:'#ffe9a0'
  },

  /* ---------- Chave do LocalStorage ---------- */
  SAVE_KEY: 'reino_auren_save_v1',

  /* ---------- Depuração ---------- */
  DEBUG: false   // true = desenha caixas de colisão na tela
};

/* Congela para evitar alterações acidentais em runtime */
Object.freeze(CONFIG);
