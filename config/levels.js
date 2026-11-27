/* =========================================================================
   Hive Guardians — wave / level definitions
   -------------------------------------------------------------------------
   波次完全原创：每波定义刷怪表（类型 / 权重 / 间隔 / 高度带）、
   敌人属性覆盖与 Boss 血量。waveType: "normal" | "boss"
   ========================================================================= */

export const ENEMY_TYPES = {
  wasp: {
    hp: 1, score: 100, speed: [130, 190], size: 34,
    fire: null,
  },
  hornet: {
    hp: 2, score: 150, speed: [95, 145], size: 40,
    fire: { kind: "bomb", interval: [2.6, 4.2], bombSpeed: 190 },
  },
  beetle: {
    hp: 4, score: 250, speed: [55, 85], size: 48,
    fire: { kind: "spike", interval: [2.2, 3.4], bombSpeed: 240, burst: 3 },
  },
  queen: {
    hp: 26, score: 1500, speed: [70, 70], size: 96,
    fire: { kind: "bomb", interval: [1.6, 2.4], bombSpeed: 210 },
    boss: true,
  },
};

export const LEVELS = [
  {
    id: 1, waveType: "normal", name: { en: "Pollen Patrol", zh: "花尘巡逻" },
    duration: 90,
    spawn: {
      table: [["wasp", 1]],
      interval: [1.6, 2.3],
    },
    drops: ["nectar", "shield", "jelly", "pollen"],
  },
  {
    id: 2, waveType: "normal", name: { en: "Thorn Raiders", zh: "荆棘掠夺者" },
    duration: 95,
    spawn: {
      table: [["wasp", 3], ["hornet", 2]],
      interval: [1.4, 2.0],
    },
    drops: ["nectar", "shield", "jelly", "sunseed"],
  },
  {
    id: 3, waveType: "boss", name: { en: "Queen Vespera", zh: "胡蜂女王·薇丝帕拉" },
    duration: 120,
    spawn: { table: [["wasp", 1]], interval: [4.5, 6.0] },
    boss: { type: "queen", hp: 26, adds: 2 },
    drops: ["nectar", "shield", "jelly", "double"],
  },
  {
    id: 4, waveType: "normal", name: { en: "Amber Skies", zh: "琥珀天空" },
    duration: 100,
    spawn: {
      table: [["wasp", 3], ["hornet", 3]],
      interval: [1.1, 1.7],
    },
    drops: ["nectar", "shield", "sunseed", "double"],
  },
  {
    id: 5, waveType: "normal", name: { en: "Ironshells", zh: "铁壳兵团" },
    duration: 105,
    spawn: {
      table: [["wasp", 3], ["hornet", 3], ["beetle", 2]],
      interval: [1.1, 1.6],
    },
    drops: ["nectar", "shield", "jelly", "double"],
  },
  {
    id: 6, waveType: "boss", name: { en: "Queen Vespera Returns", zh: "女王再临" },
    duration: 130,
    spawn: { table: [["hornet", 1]], interval: [4.0, 5.5] },
    boss: { type: "queen", hp: 40, adds: 3 },
    drops: ["nectar", "shield", "jelly", "double"],
  },
  {
    id: 7, waveType: "normal", name: { en: "Golden Frenzy", zh: "金色狂潮" },
    duration: 110,
    spawn: {
      table: [["wasp", 4], ["hornet", 4], ["beetle", 2]],
      interval: [0.9, 1.4],
    },
    drops: ["nectar", "shield", "sunseed", "double", "pollen"],
  },
  {
    id: 8, waveType: "normal", name: { en: "The Last Swarm", zh: "终末虫群" },
    duration: 115,
    spawn: {
      table: [["wasp", 4], ["hornet", 4], ["beetle", 3]],
      interval: [0.8, 1.25],
    },
    drops: ["nectar", "shield", "jelly", "double", "sunseed"],
  },
  {
    id: 9, waveType: "boss", name: { en: "Vespera, wrath of the hive", zh: "薇丝帕拉·巢怒" },
    duration: 150,
    spawn: { table: [["beetle", 1]], interval: [4.5, 6.0] },
    boss: { type: "queen", hp: 62, adds: 3, enraged: true },
    drops: ["nectar", "shield", "jelly", "double", "sunseed"],
  },
];

/* 补给品种定义（蒲公英降落伞吊着露珠） */
export const DROPS = {
  nectar:  { color: "#ff9d3c", kind: "ammo",   score: 200 },
  double:  { color: "#ffd23f", kind: "double", score: 200 },
  shield:  { color: "#7ec4ff", kind: "shield", score: 200 },
  jelly:   { color: "#ff6f91", kind: "life",   score: 200 },
  sunseed: { color: "#ffe066", kind: "time",   score: 200 },
  pollen:  { color: "#c58cff", kind: "score",  score: 800 },
};
