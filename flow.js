// ============================================================
// flow.js – HEMS カーボンクレジット創出デモ
//           SVG フロー図描画 & アニメーションエンジン
// ============================================================

(function () {
  'use strict';

  // ── 施主3軒の定義 ──────────────────────────────────────────
  const OWNERS = [
    { id: 'owner1', label: '施主A', x: 43, y: 150, icon: '🏠' },
    { id: 'owner2', label: '施主B', x: 43, y: 300, icon: '🏠' },
    { id: 'owner3', label: '施主C', x: 43, y: 450, icon: '🏠' },
  ];
  const OWNER_COLOR = '#10b981';

  // ── Step毎のノード定義 ───────────────────────────────────────
  // Step 0 (1st Step): ハウスメーカー
  const NODES_STEP0 = {
    builder:  { id: 'builder',  label: 'ハウスメーカー',      x: 280, y: 150, icon: '🏗️', color: '#f59e0b' },
    facility: { id: 'facility', label: 'ファシリティメーカー', x: 480, y: 430, icon: '⚡', color: '#00d4ff' },
    itvendor: { id: 'itvendor', label: 'ITベンダー',         x: 690, y: 300, icon: '💻', color: '#7c3aed' },
    credit:   { id: 'credit',   label: 'クレジット事務局',    x: 927, y: 300, icon: '🏛️', color: '#ef4444' },
  };

  // Step 1 (2nd Step): ハウスメーカー3軒 + 銀行・自治体3軒
  const OWNERS_STEP1_BLD = [
    { id: 'owner-bld-0', label: '施主A', x: 43, y: 80,  icon: '🏠' },
    { id: 'owner-bld-1', label: '施主B', x: 43, y: 160, icon: '🏠' },
    { id: 'owner-bld-2', label: '施主C', x: 43, y: 240, icon: '🏠' },
  ];
  const OWNERS_STEP1_BNK = [
    { id: 'owner-bnk-0', label: '施主D', x: 43, y: 340, icon: '🏠' },
    { id: 'owner-bnk-1', label: '施主E', x: 43, y: 420, icon: '🏠' },
    { id: 'owner-bnk-2', label: '施主F', x: 43, y: 500, icon: '🏠' },
  ];
  const OWNERS_STEP1_ALL = OWNERS_STEP1_BLD.concat(OWNERS_STEP1_BNK);

  const NODES_STEP1 = {
    builder:  { id: 'builder',  label: 'ハウスメーカー',      x: 250, y: 160, icon: '🏗️', color: '#f59e0b' },
    bank:     { id: 'bank',     label: '銀行・自治体',        x: 250, y: 420, icon: '🏦', color: '#06b6d4' },
    facility: { id: 'facility', label: 'ファシリティメーカー', x: 480, y: 290, icon: '⚡', color: '#00d4ff' },
    itvendor: { id: 'itvendor', label: 'ITベンダー',         x: 690, y: 200, icon: '💻', color: '#7c3aed' },
    credit:   { id: 'credit',   label: 'クレジット事務局',    x: 927, y: 200, icon: '🏛️', color: '#ef4444' },
  };

  // Step 2 (3rd Step): DERMS市場参画
  const NODES_STEP2 = {
    facility: { id: 'facility', label: 'ファシリティメーカー', x: 480, y: 430, icon: '⚡', color: '#00d4ff' },
    itvendor: { id: 'itvendor', label: 'ITベンダー',         x: 690, y: 300, icon: '💻', color: '#7c3aed' },
    derms:    { id: 'derms',    label: 'DERMS市場',          x: 927, y: 430, icon: '⚡', color: '#f97316' },
  };

  const NS = 'http://www.w3.org/2000/svg';
  const NODE_W = 140;
  const NODE_H = 60;
  const OWNER_W = 100;
  const OWNER_H = 50;
  const PHASE_COLOR = '#00d4ff';

  let svgEl = null;
  let currentPhase = -1;
  let currentStep = 0;
  let phaseTimers = [];
  let animationId = 0;

  // 現在のStepのノード定義を返す
  function getNodes() {
    if (currentStep === 0) return NODES_STEP0;
    if (currentStep === 1) return NODES_STEP1;
    return NODES_STEP2;
  }

  // ── SVG ヘルパー ────────────────────────────────────────────
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(k => e.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }

  // ── defs ────────────────────────────────────────────────────
  function ensureDefs(svg) {
    let defs = svg.querySelector('defs');
    if (!defs) defs = el('defs', null, svg);

    if (!svg.querySelector('#glowParticle')) {
      const f = el('filter', { id: 'glowParticle', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
      el('feGaussianBlur', { stdDeviation: '3', result: 'blur' }, f);
      const mg = el('feMerge', null, f);
      el('feMergeNode', { in: 'blur' }, mg);
      el('feMergeNode', { in: 'SourceGraphic' }, mg);
    }

    if (!svg.querySelector('#arrowhead')) {
      const marker = el('marker', {
        id: 'arrowhead', viewBox: '0 0 10 7', refX: '10', refY: '3.5',
        markerWidth: '8', markerHeight: '6', orient: 'auto-start-reverse',
      }, defs);
      el('polygon', { points: '0 0, 10 3.5, 0 7', fill: PHASE_COLOR }, marker);
    }

    return defs;
  }

  // ── 施主ノード描画 ─────────────────────────────────────────
  function drawOwners(svg, g, ownerList) {
    (ownerList || OWNERS).forEach(function (o) {
      var ng = el('g', {
        class: 'node owner-node',
        'data-id': o.id,
        transform: 'translate(' + (o.x - OWNER_W / 2) + ', ' + (o.y - OWNER_H / 2) + ')',
      }, g);

      el('rect', {
        width: OWNER_W, height: OWNER_H, rx: 12,
        fill: 'rgba(255,255,255,0.08)',
        stroke: OWNER_COLOR, 'stroke-opacity': '0.5', 'stroke-width': '1.5',
      }, ng);

      var iconEl = el('text', {
        x: OWNER_W / 2, y: -2, 'text-anchor': 'middle', 'font-size': '18px',
      }, ng);
      iconEl.textContent = o.icon;

      var labelEl = el('text', {
        x: OWNER_W / 2, y: OWNER_H / 2 + 4, 'text-anchor': 'middle',
        fill: '#ffffff', 'font-size': '12px', 'font-weight': '600', 'dominant-baseline': 'middle',
      }, ng);
      labelEl.textContent = o.label;
    });
  }

  // ── その他ノード描画（任意のノード定義を受け取る） ─────────
  function drawOtherNodes(svg, g, nodes) {
    Object.keys(nodes).forEach(function (key) {
      var n = nodes[key];
      var ng = el('g', {
        class: 'node',
        'data-id': n.id,
        transform: 'translate(' + (n.x - NODE_W / 2) + ', ' + (n.y - NODE_H / 2) + ')',
      }, g);

      el('rect', {
        width: NODE_W, height: NODE_H, rx: 16,
        fill: 'rgba(255,255,255,0.08)',
        stroke: n.color, 'stroke-opacity': '0.5', 'stroke-width': '1.5',
      }, ng);

      var iconEl = el('text', {
        x: NODE_W / 2, y: -4, 'text-anchor': 'middle', 'font-size': '22px',
      }, ng);
      iconEl.textContent = n.icon;

      var labelEl = el('text', {
        x: NODE_W / 2, y: NODE_H / 2 + 5, 'text-anchor': 'middle',
        fill: '#ffffff', 'font-size': '14px', 'font-weight': '600', 'dominant-baseline': 'middle',
      }, ng);
      labelEl.textContent = n.label;
    });
  }

  // ── パス計算 ────────────────────────────────────────────────
  function calcPathBetween(ax, ay, aw, ah, bx, by, bw, bh) {
    var sx, sy, ex, ey;
    if (ax < bx) {
      sx = ax + aw / 2; sy = ay; ex = bx - bw / 2; ey = by;
    } else {
      sx = ax - aw / 2; sy = ay; ex = bx + bw / 2; ey = by;
    }
    var mx = (sx + ex) / 2;
    if (Math.abs(sy - ey) > 30) {
      return 'M ' + sx + ' ' + sy + ' C ' + mx + ' ' + sy + ', ' + mx + ' ' + ey + ', ' + ex + ' ' + ey;
    }
    var my = (sy + ey) / 2;
    return 'M ' + sx + ' ' + sy + ' Q ' + mx + ' ' + (my - 15) + ', ' + ex + ' ' + ey;
  }

  function calcSelfLoop(nx, ny, nh) {
    var sy = ny - nh / 2;
    return 'M ' + (nx - 30) + ' ' + sy + ' C ' + (nx - 50) + ' ' + (sy - 70) + ', ' + (nx + 50) + ' ' + (sy - 70) + ', ' + (nx + 30) + ' ' + sy;
  }

  // ══════════════════════════════════════════════════════════════
  //  Step 0 (1st Step) — パス描画
  // ══════════════════════════════════════════════════════════════

  function drawStep0Phase0Paths(svg, connGroup) {
    var b = NODES_STEP0.builder;
    OWNERS.forEach(function (o, idx) {
      var d = calcPathBetween(o.x, o.y, OWNER_W, OWNER_H, b.x, b.y, NODE_W, NODE_H);
      el('path', {
        id: 'phase0-path-' + idx, d: d, fill: 'none',
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
        class: 'conn-path', 'data-phase': '0',
      }, connGroup);
    });

    var f = NODES_STEP0.facility;
    var d2 = calcPathBetween(b.x, b.y, NODE_W, NODE_H, f.x, f.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase0-bld-fac', d: d2, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
      class: 'conn-path', 'data-phase': '0',
    }, connGroup);

    // ラベル: 承諾書提出
    var labelX = (OWNERS[2].x + b.x) / 2;
    var labelY = (OWNERS[0].y + OWNERS[0].y) / 2 - 10;
    el('rect', {
      x: labelX - 50, y: labelY - 12, width: 100, height: 24, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '0',
    }, connGroup);
    var t = el('text', {
      x: labelX, y: labelY + 2, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '0',
    }, connGroup);
    t.textContent = '承諾書提出';

    // ラベル: 承諾書データ送信
    var lx2 = (b.x + f.x) / 2;
    var ly2 = (b.y + f.y) / 2 - 15;
    el('rect', {
      x: lx2 - 65, y: ly2 - 12, width: 130, height: 24, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '0',
    }, connGroup);
    var t2 = el('text', {
      x: lx2, y: ly2 + 2, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '0',
    }, connGroup);
    t2.textContent = '承諾書データ送信';
  }

  function drawStep0Phase1Paths(svg, connGroup) {
    var f = NODES_STEP0.facility;
    var it = NODES_STEP0.itvendor;

    OWNERS.forEach(function (o, idx) {
      var d = calcPathBetween(o.x, o.y, OWNER_W, OWNER_H, f.x, f.y, NODE_W, NODE_H);
      el('path', {
        id: 'phase1-owner-' + idx, d: d, fill: 'none',
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
        class: 'conn-path', 'data-phase': '1',
      }, connGroup);
    });

    var d2 = calcPathBetween(f.x, f.y, NODE_W, NODE_H, it.x, it.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase1-fac-it', d: d2, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
      class: 'conn-path', 'data-phase': '1',
    }, connGroup);

    // ラベル: HEMSデータ
    var lx1 = (OWNERS[2].x + f.x) / 2;
    var ly1 = (OWNERS[2].y + f.y) / 2 - 15;
    el('rect', {
      x: lx1 - 65, y: ly1 - 20, width: 130, height: 40, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '1',
    }, connGroup);
    var t1 = el('text', {
      x: lx1, y: ly1 - 5, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '1',
    }, connGroup);
    t1.textContent = 'HEMSデータ送信';
    var t1b = el('text', {
      x: lx1, y: ly1 + 11, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '10px', opacity: '0.7', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '1',
    }, connGroup);
    t1b.textContent = '（継続的）';

    // ラベル: データ突合
    var lx2 = (f.x + it.x) / 2;
    var ly2 = (f.y + it.y) / 2 - 15;
    el('rect', {
      x: lx2 - 60, y: ly2 - 12, width: 120, height: 24, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '1',
    }, connGroup);
    var t2 = el('text', {
      x: lx2, y: ly2 + 2, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '1',
    }, connGroup);
    t2.textContent = 'データ突合・連携';
  }

  function drawStep0Phase2Paths(svg, connGroup) {
    var it = NODES_STEP0.itvendor;
    var cr = NODES_STEP0.credit;
    var f = NODES_STEP0.facility;
    var b = NODES_STEP0.builder;

    var d1 = calcPathBetween(it.x, it.y, NODE_W, NODE_H, cr.x, cr.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase2-it-cr', d: d1, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
    }, connGroup);

    var dSelf = calcSelfLoop(cr.x, cr.y, NODE_H);
    el('path', {
      id: 'phase2-self', d: dSelf, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
    }, connGroup);

    var d3 = calcPathBetween(cr.x, cr.y, NODE_W, NODE_H, f.x, f.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase2-cr-fac', d: d3, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
    }, connGroup);

    var d4 = calcPathBetween(f.x, f.y, NODE_W, NODE_H, b.x, b.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase2-fac-bld', d: d4, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
    }, connGroup);

    OWNERS.forEach(function (o, idx) {
      var d5 = calcPathBetween(b.x, b.y, NODE_W, NODE_H, o.x, o.y, OWNER_W, OWNER_H);
      el('path', {
        id: 'phase2-bld-own-' + idx, d: d5, fill: 'none',
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
      }, connGroup);
    });

    // ラベル群
    var labels = [
      { pathFrom: it, pathTo: cr, text: '年次データ送信' },
      { x: cr.x, y: cr.y - NODE_H / 2 - 45, text: '自動バリデーション\n+ 一部目視審査' },
      { pathFrom: cr, pathTo: f, text: 'クレジット発行' },
      { pathFrom: f, pathTo: b, text: '還付金' },
      { pathFrom: b, pathTo: OWNERS[2], text: '還付金（一部）' },
    ];

    labels.forEach(function (lbl) {
      var lx, ly;
      if (lbl.pathFrom && lbl.pathTo) {
        lx = (lbl.pathFrom.x + lbl.pathTo.x) / 2;
        ly = (lbl.pathFrom.y + lbl.pathTo.y) / 2 - 15;
      } else {
        lx = lbl.x; ly = lbl.y;
      }
      var lines = lbl.text.split('\n');
      var maxLen = 0;
      lines.forEach(function (l) { if (l.length > maxLen) maxLen = l.length; });
      var bgW = maxLen * 12 + 16;
      var bgH = lines.length * 16 + 8;
      el('rect', {
        x: lx - bgW / 2, y: ly - bgH / 2, width: bgW, height: bgH, rx: 6,
        fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '2',
      }, connGroup);
      lines.forEach(function (line, li) {
        var ty = ly - ((lines.length - 1) * 8) + li * 16;
        var lt = el('text', {
          x: lx, y: ty, 'text-anchor': 'middle', fill: '#ffffff',
          'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '2',
        }, connGroup);
        lt.textContent = line;
      });
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  Step 1 (2nd Step) — パス描画（ハウスメーカー + 銀行・自治体）
  // ══════════════════════════════════════════════════════════════

  function drawStep1Phase0Paths(svg, connGroup) {
    var b = NODES_STEP1.builder;
    var bk = NODES_STEP1.bank;
    var f = NODES_STEP1.facility;

    // 施主A~E → ハウスメーカー
    OWNERS_STEP1_BLD.forEach(function (o, i) {
      var d = calcPathBetween(o.x, o.y, OWNER_W, OWNER_H, b.x, b.y, NODE_W, NODE_H);
      el('path', {
        id: 'phase0-path-bld-' + i, d: d, fill: 'none',
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
        class: 'conn-path', 'data-phase': '0',
      }, connGroup);
    });

    // 施主F~J → 銀行・自治体
    OWNERS_STEP1_BNK.forEach(function (o, i) {
      var d = calcPathBetween(o.x, o.y, OWNER_W, OWNER_H, bk.x, bk.y, NODE_W, NODE_H);
      el('path', {
        id: 'phase0-path-bnk-' + i, d: d, fill: 'none',
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
        class: 'conn-path', 'data-phase': '0',
      }, connGroup);
    });

    // ハウスメーカー→ファシリティ
    var d2 = calcPathBetween(b.x, b.y, NODE_W, NODE_H, f.x, f.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase0-bld-fac', d: d2, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
      class: 'conn-path', 'data-phase': '0',
    }, connGroup);

    // 銀行・自治体→ファシリティ
    var d3 = calcPathBetween(bk.x, bk.y, NODE_W, NODE_H, f.x, f.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase0-bnk-fac', d: d3, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
      class: 'conn-path', 'data-phase': '0',
    }, connGroup);

    // ラベル: 承諾書提出（上グループ）
    var labelX = (OWNERS_STEP1_BLD[0].x + b.x) / 2;
    var labelY = OWNERS_STEP1_BLD[0].y - 14;
    el('rect', {
      x: labelX - 50, y: labelY - 12, width: 100, height: 24, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '0',
    }, connGroup);
    var t = el('text', {
      x: labelX, y: labelY + 2, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '0',
    }, connGroup);
    t.textContent = '承諾書提出';

    // ラベル: 承諾書データ送信
    var lx2 = (b.x + f.x) / 2 - 20;
    var ly2 = (b.y + f.y) / 2 - 20;
    el('rect', {
      x: lx2 - 65, y: ly2 - 12, width: 130, height: 24, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '0',
    }, connGroup);
    var t2 = el('text', {
      x: lx2, y: ly2 + 2, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '0',
    }, connGroup);
    t2.textContent = '承諾書データ送信';
  }

  function drawStep1Phase1Paths(svg, connGroup) {
    var f = NODES_STEP1.facility;
    var it = NODES_STEP1.itvendor;

    // 全10施主 → ファシリティ
    OWNERS_STEP1_ALL.forEach(function (o, idx) {
      var d = calcPathBetween(o.x, o.y, OWNER_W, OWNER_H, f.x, f.y, NODE_W, NODE_H);
      el('path', {
        id: 'phase1-owner-' + idx, d: d, fill: 'none',
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
        class: 'conn-path', 'data-phase': '1',
      }, connGroup);
    });

    var d2 = calcPathBetween(f.x, f.y, NODE_W, NODE_H, it.x, it.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase1-fac-it', d: d2, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
      class: 'conn-path', 'data-phase': '1',
    }, connGroup);

    // ラベル: HEMSデータ
    var lx1 = (OWNERS_STEP1_ALL[4].x + f.x) / 2;
    var ly1 = f.y - 15;
    el('rect', {
      x: lx1 - 65, y: ly1 - 20, width: 130, height: 40, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '1',
    }, connGroup);
    var t1 = el('text', {
      x: lx1, y: ly1 - 5, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '1',
    }, connGroup);
    t1.textContent = 'HEMSデータ送信';
    var t1b = el('text', {
      x: lx1, y: ly1 + 11, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '10px', opacity: '0.7', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '1',
    }, connGroup);
    t1b.textContent = '（継続的）';

    // ラベル: データ突合
    var lx2 = (f.x + it.x) / 2;
    var ly2 = (f.y + it.y) / 2 - 15;
    el('rect', {
      x: lx2 - 60, y: ly2 - 12, width: 120, height: 24, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '1',
    }, connGroup);
    var t2 = el('text', {
      x: lx2, y: ly2 + 2, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '1',
    }, connGroup);
    t2.textContent = 'データ突合・連携';
  }

  function drawStep1Phase2Paths(svg, connGroup) {
    var it = NODES_STEP1.itvendor;
    var cr = NODES_STEP1.credit;
    var f = NODES_STEP1.facility;
    var b = NODES_STEP1.builder;
    var bk = NODES_STEP1.bank;

    // ITベンダー→クレジット事務局
    var d1 = calcPathBetween(it.x, it.y, NODE_W, NODE_H, cr.x, cr.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase2-it-cr', d: d1, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
    }, connGroup);

    // クレジット事務局 自己ループ（バリデーション）
    var dSelf = calcSelfLoop(cr.x, cr.y, NODE_H);
    el('path', {
      id: 'phase2-self', d: dSelf, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
    }, connGroup);

    // クレジット事務局→ファシリティ
    var d3 = calcPathBetween(cr.x, cr.y, NODE_W, NODE_H, f.x, f.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase2-cr-fac', d: d3, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
    }, connGroup);

    // ファシリティ→ハウスメーカー（還付金ルート1）
    var d4a = calcPathBetween(f.x, f.y, NODE_W, NODE_H, b.x, b.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase2-fac-bld', d: d4a, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
    }, connGroup);

    // ファシリティ→銀行・自治体（還付金ルート2）
    var d4b = calcPathBetween(f.x, f.y, NODE_W, NODE_H, bk.x, bk.y, NODE_W, NODE_H);
    el('path', {
      id: 'phase2-fac-bnk', d: d4b, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
    }, connGroup);

    // ハウスメーカー→施主A~E
    OWNERS_STEP1_BLD.forEach(function (o, i) {
      var d5 = calcPathBetween(b.x, b.y, NODE_W, NODE_H, o.x, o.y, OWNER_W, OWNER_H);
      el('path', {
        id: 'phase2-bld-own-' + i, d: d5, fill: 'none',
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
      }, connGroup);
    });

    // 銀行・自治体→施主F~J
    OWNERS_STEP1_BNK.forEach(function (o, i) {
      var d5 = calcPathBetween(bk.x, bk.y, NODE_W, NODE_H, o.x, o.y, OWNER_W, OWNER_H);
      el('path', {
        id: 'phase2-bnk-own-' + i, d: d5, fill: 'none',
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', class: 'conn-path', 'data-phase': '2',
      }, connGroup);
    });

    // ラベル群
    var labels = [
      { pathFrom: it, pathTo: cr, text: '年次データ送信' },
      { x: cr.x, y: cr.y - NODE_H / 2 - 45, text: '自動バリデーション\n+ 一部目視審査' },
      { pathFrom: cr, pathTo: f, text: 'クレジット発行' },
      { pathFrom: f, pathTo: b, text: '還付金' },
      { pathFrom: f, pathTo: bk, text: '還付金' },
      { pathFrom: b, pathTo: OWNERS_STEP1_BLD[2], text: '還付金（一部）' },
      { pathFrom: bk, pathTo: OWNERS_STEP1_BNK[2], text: '還付金（一部）' },
    ];

    labels.forEach(function (lbl) {
      var lx, ly;
      if (lbl.pathFrom && lbl.pathTo) {
        lx = (lbl.pathFrom.x + lbl.pathTo.x) / 2;
        ly = (lbl.pathFrom.y + lbl.pathTo.y) / 2 - 15;
      } else {
        lx = lbl.x; ly = lbl.y;
      }
      var lines = lbl.text.split('\n');
      var maxLen = 0;
      lines.forEach(function (l) { if (l.length > maxLen) maxLen = l.length; });
      var bgW = maxLen * 12 + 16;
      var bgH = lines.length * 16 + 8;
      el('rect', {
        x: lx - bgW / 2, y: ly - bgH / 2, width: bgW, height: bgH, rx: 6,
        fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '2',
      }, connGroup);
      lines.forEach(function (line, li) {
        var ty = ly - ((lines.length - 1) * 8) + li * 16;
        var lt = el('text', {
          x: lx, y: ty, 'text-anchor': 'middle', fill: '#ffffff',
          'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '2',
        }, connGroup);
        lt.textContent = line;
      });
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  Step 2 (3rd Step) — パス描画（DERMS市場参画）
  // ══════════════════════════════════════════════════════════════

  function drawStep2Phase0Paths(svg, connGroup) {
    var f = NODES_STEP2.facility;
    var it = NODES_STEP2.itvendor;
    var derms = NODES_STEP2.derms;

    // 各施主→ファシリティメーカー（電力データ）
    OWNERS.forEach(function (o, idx) {
      var d = calcPathBetween(o.x, o.y, OWNER_W, OWNER_H, f.x, f.y, NODE_W, NODE_H);
      el('path', {
        id: 'step2-owner-fac-' + idx, d: d, fill: 'none',
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
        class: 'conn-path', 'data-phase': '0',
      }, connGroup);
    });

    // ファシリティメーカー→各施主（制御指令）
    OWNERS.forEach(function (o, idx) {
      // 制御線は少しオフセットして区別
      var sx = f.x - NODE_W / 2;
      var sy = f.y;
      var ex = o.x + OWNER_W / 2;
      var ey = o.y + 8;
      var mx = (sx + ex) / 2;
      var d = 'M ' + sx + ' ' + sy + ' C ' + mx + ' ' + sy + ', ' + mx + ' ' + ey + ', ' + ex + ' ' + ey;
      el('path', {
        id: 'step2-fac-owner-' + idx, d: d, fill: 'none',
        stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
        class: 'conn-path', 'data-phase': '0',
      }, connGroup);
    });

    // ファシリティメーカー→DERMS市場
    var d2 = calcPathBetween(f.x, f.y, NODE_W, NODE_H, derms.x, derms.y, NODE_W, NODE_H);
    el('path', {
      id: 'step2-fac-derms', d: d2, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
      class: 'conn-path', 'data-phase': '0',
    }, connGroup);

    // DERMS市場→ファシリティメーカー（対価）
    var d2r = calcPathBetween(derms.x, derms.y, NODE_W, NODE_H, f.x, f.y, NODE_W, NODE_H);
    el('path', {
      id: 'step2-derms-fac', d: d2r, fill: 'none',
      stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '2', 'stroke-linecap': 'round',
      class: 'conn-path', 'data-phase': '0',
    }, connGroup);

    // ITベンダー→ファシリティメーカー（点線、基盤支援）
    var d3 = calcPathBetween(it.x, it.y, NODE_W, NODE_H, f.x, f.y, NODE_W, NODE_H);
    el('path', {
      id: 'step2-it-fac', d: d3, fill: 'none',
      stroke: 'rgba(255,255,255,0.3)', 'stroke-width': '1.5', 'stroke-dasharray': '6 4',
      'stroke-linecap': 'round',
      class: 'conn-path-static',
    }, connGroup);

    // ラベル: 基盤支援（常時表示）
    var lx3 = (it.x + f.x) / 2;
    var ly3 = (it.y + f.y) / 2 - 15;
    el('rect', {
      x: lx3 - 40, y: ly3 - 12, width: 80, height: 24, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-static',
    }, connGroup);
    var tit = el('text', {
      x: lx3, y: ly3 + 2, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label-static',
    }, connGroup);
    tit.textContent = '基盤支援';

    // ラベル: 電力データ（施主→ファシリティ）
    var lx1 = (OWNERS[0].x + f.x) / 2 + 15;
    var ly1 = (OWNERS[0].y + f.y) / 2 - 15;
    el('rect', {
      x: lx1 - 65, y: ly1 - 20, width: 130, height: 40, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '0',
    }, connGroup);
    var t1 = el('text', {
      x: lx1, y: ly1 - 5, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '0',
    }, connGroup);
    t1.textContent = '電力データ送信';
    var t1b = el('text', {
      x: lx1, y: ly1 + 11, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '10px', opacity: '0.7', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '0',
    }, connGroup);
    t1b.textContent = '（継続的）';

    // ラベル: 制御指令（ファシリティ→施主）
    var lx4 = (OWNERS[2].x + f.x) / 2 - 15;
    var ly4 = (OWNERS[2].y + f.y) / 2 + 20;
    el('rect', {
      x: lx4 - 50, y: ly4 - 20, width: 100, height: 40, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '0',
    }, connGroup);
    var t4 = el('text', {
      x: lx4, y: ly4 - 5, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '0',
    }, connGroup);
    t4.textContent = '制御指令';
    var t4b = el('text', {
      x: lx4, y: ly4 + 11, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '10px', opacity: '0.7', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '0',
    }, connGroup);
    t4b.textContent = '（需給調整）';

    // ラベル: 電力調整力提供（ファシリティ→DERMS）
    var lx2 = (f.x + derms.x) / 2;
    var ly2 = (f.y + derms.y) / 2 - 25;
    el('rect', {
      x: lx2 - 65, y: ly2 - 12, width: 130, height: 24, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '0',
    }, connGroup);
    var t2 = el('text', {
      x: lx2, y: ly2 + 2, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '0',
    }, connGroup);
    t2.textContent = '電力調整力を提供';

    // ラベル: 対価（DERMS→ファシリティ）
    var lx5 = (f.x + derms.x) / 2;
    var ly5 = (f.y + derms.y) / 2 + 20;
    el('rect', {
      x: lx5 - 65, y: ly5 - 12, width: 130, height: 24, rx: 6,
      fill: 'rgba(0,0,0,0.6)', class: 'conn-label-bg', 'data-phase': '0',
    }, connGroup);
    var t5 = el('text', {
      x: lx5, y: ly5 + 2, 'text-anchor': 'middle', fill: '#ffffff',
      'font-size': '12px', 'dominant-baseline': 'middle', class: 'conn-label', 'data-phase': '0',
    }, connGroup);
    t5.textContent = '調整力の対価 💰';
  }

  // ── 色定義 ──────────────────────────────────────────────────
  var COLOR_GRAY = '#999999';    // 承諾書
  var COLOR_CYAN = '#00d4ff';    // データ
  var COLOR_YELLOW = '#fbbf24';  // クレジット/お金
  var COLOR_LIME = '#84cc16';    // DERMS市場向けアグリゲーションデータ

  // ── JSベースのパーティクルアニメーション ─────────────────────
  var activeParticles = [];
  var rafId = null;
  var accumulatedCoins = [];

  function ensureParticleLayer(svg) {
    var pg = svg.querySelector('#layer-particles');
    if (!pg) pg = el('g', { id: 'layer-particles' }, svg);
    return pg;
  }

  function ensureCoinLayer(svg) {
    var cg = svg.querySelector('#layer-coins');
    if (!cg) cg = el('g', { id: 'layer-coins' }, svg);
    return cg;
  }

  function animateParticles() {
    var now = performance.now();
    var stillActive = false;

    activeParticles.forEach(function (p) {
      if (!p.active) return;
      var elapsed = now - p.startTime;
      if (elapsed < 0) { stillActive = true; return; }

      var progress = elapsed / p.durMs;

      if (p.loop) {
        progress = progress % 1;
        stillActive = true;
      } else {
        if (progress >= 1) {
          p.circle.setAttribute('opacity', '0');
          p.active = false;
          if (p.onEnd) p.onEnd(p);
          return;
        }
        stillActive = true;
      }

      var pathLen = p.pathEl.getTotalLength();
      var pt = p.pathEl.getPointAtLength(progress * pathLen);
      p.circle.setAttribute('cx', pt.x);
      p.circle.setAttribute('cy', pt.y);

      var opacity;
      if (progress < 0.05) opacity = progress / 0.05;
      else if (!p.onEnd && progress > 0.9) opacity = (1 - progress) / 0.1;
      else opacity = 1;
      p.circle.setAttribute('opacity', opacity);
    });

    if (stillActive) {
      rafId = requestAnimationFrame(animateParticles);
    } else {
      rafId = null;
    }
  }

  function startRAF() {
    if (!rafId) rafId = requestAnimationFrame(animateParticles);
  }

  function shootOneParticle(svg, pathId, durMs, delayMs, color, opts) {
    var pg = ensureParticleLayer(svg);
    var pathEl = svg.querySelector('#' + pathId);
    if (!pathEl) return;

    var r = (opts && opts.size) || 5;
    var c = el('circle', {
      r: String(r), fill: color || PHASE_COLOR, filter: 'url(#glowParticle)', opacity: '0',
    }, pg);

    activeParticles.push({
      circle: c, pathEl: pathEl,
      startTime: performance.now() + (delayMs || 0),
      durMs: durMs || 1500, loop: false, active: true,
      onEnd: (opts && opts.onEnd) || null,
    });
    startRAF();
  }

  function spawnLoopParticle(svg, pathId, durMs, delayMs, color, opts) {
    var pg = ensureParticleLayer(svg);
    var pathEl = svg.querySelector('#' + pathId);
    if (!pathEl) return;

    var r = (opts && opts.size) || 4;
    var c = el('circle', {
      r: String(r), fill: color || PHASE_COLOR, filter: 'url(#glowParticle)', opacity: '0',
    }, pg);

    activeParticles.push({
      circle: c, pathEl: pathEl,
      startTime: performance.now() + (delayMs || 0),
      durMs: durMs || 3000, loop: true, active: true,
    });
    startRAF();
  }

  function addCoin(svg, x, y, r, color, label) {
    var cg = ensureCoinLayer(svg);
    var coin = el('circle', {
      cx: x, cy: y, r: String(r),
      fill: color, filter: 'url(#glowParticle)', opacity: '0',
    }, cg);
    if (label) {
      var txt = el('text', {
        x: x, y: y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        fill: '#000', 'font-size': String(Math.max(8, r * 0.8)) + 'px', 'font-weight': 'bold', opacity: '0',
      }, cg);
      txt.textContent = label;
      accumulatedCoins.push(txt);
      setTimeout(function () { txt.setAttribute('opacity', '1'); }, 50);
    }
    accumulatedCoins.push(coin);
    setTimeout(function () { coin.setAttribute('opacity', '0.9'); }, 50);
  }

  function clearCoins() {
    var cg = svgEl && svgEl.querySelector('#layer-coins');
    if (cg) cg.innerHTML = '';
    accumulatedCoins = [];
  }

  function clearParticles(svg) {
    var pg = svg.querySelector('#layer-particles');
    if (pg) pg.innerHTML = '';
    activeParticles = [];
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  // ── パスをアクティブ化 ──────────────────────────────────────
  function activatePath(pathId, color) {
    var p = svgEl.querySelector('#' + pathId);
    if (p) {
      p.setAttribute('stroke', color || PHASE_COLOR);
      p.setAttribute('stroke-width', '2.5');
      p.setAttribute('stroke-opacity', '1');
    }
  }

  function deactivateAllPaths() {
    svgEl.querySelectorAll('.conn-path').forEach(function (p) {
      p.setAttribute('stroke', 'rgba(255,255,255,0.08)');
      p.setAttribute('stroke-width', '2');
    });
  }

  // ── ノードハイライト ────────────────────────────────────────
  function doHighlightNodes(nodeIds) {
    if (!svgEl) return;
    var nodes = getNodes();
    svgEl.querySelectorAll('.node').forEach(function (ng) {
      var id = ng.getAttribute('data-id');
      if (nodeIds.indexOf(id) !== -1) {
        var color = OWNER_COLOR;
        if (nodes[id]) color = nodes[id].color;
        ng.style.filter = 'drop-shadow(0 0 15px ' + color + ')';
        var rect = ng.querySelector('rect');
        rect.setAttribute('stroke-opacity', '1');
        rect.setAttribute('stroke-width', '2');
      }
    });
  }

  function doClearHighlights() {
    if (!svgEl) return;
    svgEl.querySelectorAll('.node').forEach(function (ng) {
      ng.style.filter = '';
      var rect = ng.querySelector('rect');
      rect.setAttribute('stroke-opacity', '0.5');
      rect.setAttribute('stroke-width', '1.5');
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  Step 0 (1st Step) — フェーズ実行
  // ══════════════════════════════════════════════════════════════

  function runStep0Phase0(myId) {
    deactivateAllPaths();
    clearParticles(svgEl);
    clearCoins();
    doClearHighlights();

    doHighlightNodes(['builder', 'facility', 'owner1', 'owner2', 'owner3', 'owner4', 'owner5']);

    OWNERS.forEach(function (o, idx) {
      var pathId = 'phase0-path-' + idx;
      phaseTimers.push(setTimeout(function () {
        if (animationId !== myId) return;
        activatePath(pathId, COLOR_GRAY);
        shootOneParticle(svgEl, pathId, 1200, 0, COLOR_GRAY);
      }, idx * 800));
    });

    var allDoneTime = (OWNERS.length - 1) * 800 + 1200 + 500;
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase0-bld-fac', COLOR_GRAY);
      shootOneParticle(svgEl, 'phase0-bld-fac', 1500, 0, COLOR_GRAY, { size: 8 });
    }, allDoneTime));
  }

  function runStep0Phase1(myId) {
    deactivateAllPaths();
    clearParticles(svgEl);
    clearCoins();
    doClearHighlights();

    var allOwnerIds = OWNERS.map(function (o) { return o.id; });
    doHighlightNodes(allOwnerIds.concat(['facility', 'itvendor']));

    OWNERS.forEach(function (o, idx) {
      var pathId = 'phase1-owner-' + idx;
      phaseTimers.push(setTimeout(function () {
        if (animationId !== myId) return;
        activatePath(pathId, COLOR_CYAN);
        spawnLoopParticle(svgEl, pathId, 2500 + idx * 200, 0, COLOR_CYAN);
        spawnLoopParticle(svgEl, pathId, 2500 + idx * 200, 1200 + idx * 100, COLOR_CYAN);
      }, idx * 300));
    });

    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase1-fac-it', COLOR_CYAN);
      spawnLoopParticle(svgEl, 'phase1-fac-it', 2000, 0, COLOR_CYAN, { size: 8 });
      spawnLoopParticle(svgEl, 'phase1-fac-it', 2000, 700, COLOR_CYAN, { size: 8 });
      spawnLoopParticle(svgEl, 'phase1-fac-it', 2000, 1400, COLOR_CYAN, { size: 8 });
    }, 1800));
  }

  function runStep0Phase2(myId) {
    deactivateAllPaths();
    clearParticles(svgEl);
    clearCoins();
    doClearHighlights();

    doHighlightNodes(['itvendor', 'credit', 'facility', 'builder', 'owner1', 'owner2', 'owner3', 'owner4', 'owner5']);

    var fac = NODES_STEP0.facility;
    var bld = NODES_STEP0.builder;
    var coinBaseY = 530;

    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase2-it-cr', COLOR_CYAN);
      shootOneParticle(svgEl, 'phase2-it-cr', 1500, 0, COLOR_CYAN, { size: 15 });
    }, 0));

    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase2-self', COLOR_CYAN);
      shootOneParticle(svgEl, 'phase2-self', 2000, 0, COLOR_CYAN, { size: 15 });
    }, 1800));

    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase2-cr-fac', COLOR_YELLOW);
      shootOneParticle(svgEl, 'phase2-cr-fac', 1500, 0, COLOR_YELLOW, {
        size: 15,
        onEnd: function () {
          addCoin(svgEl, fac.x, coinBaseY, 12, COLOR_YELLOW, '¥');
        },
      });
    }, 4500));

    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase2-fac-bld', COLOR_YELLOW);
      shootOneParticle(svgEl, 'phase2-fac-bld', 1200, 0, COLOR_YELLOW, {
        size: 7.5,
        onEnd: function () {
          addCoin(svgEl, bld.x, bld.y + NODE_H / 2 + 30, 9, COLOR_YELLOW, '¥');
        },
      });
    }, 6500));

    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      OWNERS.forEach(function (o, idx) {
        var pathId = 'phase2-bld-own-' + idx;
        activatePath(pathId, COLOR_YELLOW);
        shootOneParticle(svgEl, pathId, 1200, idx * 300, COLOR_YELLOW, {
          size: 4,
          onEnd: function () {
            addCoin(svgEl, o.x, o.y + OWNER_H / 2 + 18, 6, COLOR_YELLOW, '¥');
          },
        });
      });
    }, 8000));
  }

  // ══════════════════════════════════════════════════════════════
  //  Step 1 (2nd Step) — フェーズ実行（銀行・自治体版）
  // ══════════════════════════════════════════════════════════════

  function runStep1Phase0(myId) {
    deactivateAllPaths();
    clearParticles(svgEl);
    clearCoins();
    doClearHighlights();

    var allIds = OWNERS_STEP1_ALL.map(function (o) { return o.id; });
    doHighlightNodes(allIds.concat(['builder', 'bank', 'facility']));

    // 施主A~E → ハウスメーカー
    OWNERS_STEP1_BLD.forEach(function (o, idx) {
      var pathId = 'phase0-path-bld-' + idx;
      phaseTimers.push(setTimeout(function () {
        if (animationId !== myId) return;
        activatePath(pathId, COLOR_GRAY);
        shootOneParticle(svgEl, pathId, 1200, 0, COLOR_GRAY);
      }, idx * 600));
    });

    // 施主F~J → 銀行・自治体（同時並行で少し遅らせて開始）
    OWNERS_STEP1_BNK.forEach(function (o, idx) {
      var pathId = 'phase0-path-bnk-' + idx;
      phaseTimers.push(setTimeout(function () {
        if (animationId !== myId) return;
        activatePath(pathId, COLOR_GRAY);
        shootOneParticle(svgEl, pathId, 1200, 0, COLOR_GRAY);
      }, idx * 600 + 200));
    });

    // 全承諾書が届いたら → ハウスメーカー→ファシリティ & 銀行→ファシリティ
    var allDoneTime = 4 * 600 + 1200 + 500;
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase0-bld-fac', COLOR_GRAY);
      shootOneParticle(svgEl, 'phase0-bld-fac', 1500, 0, COLOR_GRAY, { size: 8 });
    }, allDoneTime));

    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase0-bnk-fac', COLOR_GRAY);
      shootOneParticle(svgEl, 'phase0-bnk-fac', 1500, 0, COLOR_GRAY, { size: 8 });
    }, allDoneTime + 400));
  }

  function runStep1Phase1(myId) {
    deactivateAllPaths();
    clearParticles(svgEl);
    clearCoins();
    doClearHighlights();

    var allOwnerIds = OWNERS_STEP1_ALL.map(function (o) { return o.id; });
    doHighlightNodes(allOwnerIds.concat(['facility', 'itvendor']));

    OWNERS_STEP1_ALL.forEach(function (o, idx) {
      var pathId = 'phase1-owner-' + idx;
      phaseTimers.push(setTimeout(function () {
        if (animationId !== myId) return;
        activatePath(pathId, COLOR_CYAN);
        spawnLoopParticle(svgEl, pathId, 2500 + idx * 100, 0, COLOR_CYAN);
        spawnLoopParticle(svgEl, pathId, 2500 + idx * 100, 1200 + idx * 50, COLOR_CYAN);
      }, idx * 200));
    });

    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase1-fac-it', COLOR_CYAN);
      spawnLoopParticle(svgEl, 'phase1-fac-it', 2000, 0, COLOR_CYAN, { size: 8 });
      spawnLoopParticle(svgEl, 'phase1-fac-it', 2000, 700, COLOR_CYAN, { size: 8 });
      spawnLoopParticle(svgEl, 'phase1-fac-it', 2000, 1400, COLOR_CYAN, { size: 8 });
    }, 2200));
  }

  function runStep1Phase2(myId) {
    deactivateAllPaths();
    clearParticles(svgEl);
    clearCoins();
    doClearHighlights();

    var allOwnerIds = OWNERS_STEP1_ALL.map(function (o) { return o.id; });
    doHighlightNodes(allOwnerIds.concat(['itvendor', 'credit', 'facility', 'builder', 'bank']));

    var fac = NODES_STEP1.facility;
    var b = NODES_STEP1.builder;
    var bk = NODES_STEP1.bank;
    var coinBaseY = 555;

    // ITベンダー→クレジット事務局
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase2-it-cr', COLOR_CYAN);
      shootOneParticle(svgEl, 'phase2-it-cr', 1500, 0, COLOR_CYAN, { size: 15 });
    }, 0));

    // バリデーション（自己ループ）
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase2-self', COLOR_CYAN);
      shootOneParticle(svgEl, 'phase2-self', 2000, 0, COLOR_CYAN, { size: 15 });
    }, 1800));

    // クレジット発行 → ファシリティ
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase2-cr-fac', COLOR_YELLOW);
      shootOneParticle(svgEl, 'phase2-cr-fac', 1500, 0, COLOR_YELLOW, {
        size: 15,
        onEnd: function () {
          addCoin(svgEl, fac.x, coinBaseY, 12, COLOR_YELLOW, '¥');
        },
      });
    }, 4500));

    // ファシリティ→ハウスメーカー（還付金ルート1）
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase2-fac-bld', COLOR_YELLOW);
      shootOneParticle(svgEl, 'phase2-fac-bld', 1200, 0, COLOR_YELLOW, {
        size: 7.5,
        onEnd: function () {
          addCoin(svgEl, b.x, b.y + NODE_H / 2 + 25, 9, COLOR_YELLOW, '¥');
        },
      });
    }, 6500));

    // ファシリティ→銀行・自治体（還付金ルート2）
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('phase2-fac-bnk', COLOR_YELLOW);
      shootOneParticle(svgEl, 'phase2-fac-bnk', 1200, 0, COLOR_YELLOW, {
        size: 7.5,
        onEnd: function () {
          addCoin(svgEl, bk.x, bk.y + NODE_H / 2 + 25, 9, COLOR_YELLOW, '¥');
        },
      });
    }, 6900));

    // ハウスメーカー→施主A~E
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      OWNERS_STEP1_BLD.forEach(function (o, idx) {
        var pathId = 'phase2-bld-own-' + idx;
        activatePath(pathId, COLOR_YELLOW);
        shootOneParticle(svgEl, pathId, 1200, idx * 250, COLOR_YELLOW, {
          size: 4,
          onEnd: function () {
            addCoin(svgEl, o.x, o.y + OWNER_H / 2 + 18, 6, COLOR_YELLOW, '¥');
          },
        });
      });
    }, 8000));

    // 銀行・自治体→施主F~J
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      OWNERS_STEP1_BNK.forEach(function (o, idx) {
        var pathId = 'phase2-bnk-own-' + idx;
        activatePath(pathId, COLOR_YELLOW);
        shootOneParticle(svgEl, pathId, 1200, idx * 250, COLOR_YELLOW, {
          size: 4,
          onEnd: function () {
            addCoin(svgEl, o.x, o.y + OWNER_H / 2 + 18, 6, COLOR_YELLOW, '¥');
          },
        });
      });
    }, 8400));
  }

  // ══════════════════════════════════════════════════════════════
  //  Step 2 (3rd Step) — フェーズ実行（DERMS市場参画）
  // ══════════════════════════════════════════════════════════════

  function runStep2Phase0(myId) {
    deactivateAllPaths();
    clearParticles(svgEl);
    clearCoins();
    doClearHighlights();

    var allOwnerIds = OWNERS.map(function (o) { return o.id; });
    doHighlightNodes(allOwnerIds.concat(['facility', 'itvendor', 'derms']));

    var COLOR_GREEN = '#22c55e';
    var COLOR_ORANGE = '#f97316';

    // 各施主→ファシリティメーカー（電力データ、緑、継続的）
    OWNERS.forEach(function (o, idx) {
      var pathId = 'step2-owner-fac-' + idx;
      phaseTimers.push(setTimeout(function () {
        if (animationId !== myId) return;
        activatePath(pathId, COLOR_GREEN);
        spawnLoopParticle(svgEl, pathId, 2500 + idx * 200, 0, COLOR_GREEN);
        spawnLoopParticle(svgEl, pathId, 2500 + idx * 200, 1200 + idx * 100, COLOR_GREEN);
      }, idx * 300));
    });

    // ファシリティメーカー→各施主（制御指令、オレンジ、継続的）
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      OWNERS.forEach(function (o, idx) {
        var pathId = 'step2-fac-owner-' + idx;
        activatePath(pathId, COLOR_ORANGE);
        spawnLoopParticle(svgEl, pathId, 3000 + idx * 150, idx * 400, COLOR_ORANGE, { size: 3 });
      });
    }, 2000));

    // ファシリティメーカー→DERMS市場（電力調整力、緑、継続的）
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('step2-fac-derms', COLOR_GREEN);
      spawnLoopParticle(svgEl, 'step2-fac-derms', 2500, 0, COLOR_GREEN, { size: 10 });
      spawnLoopParticle(svgEl, 'step2-fac-derms', 2500, 800, COLOR_GREEN, { size: 10 });
      spawnLoopParticle(svgEl, 'step2-fac-derms', 2500, 1600, COLOR_GREEN, { size: 10 });
    }, 2500));

    // DERMS市場→ファシリティメーカー（調整力の対価、黄色）
    var fac = NODES_STEP2.facility;
    var coinCount = 0;
    phaseTimers.push(setTimeout(function () {
      if (animationId !== myId) return;
      activatePath('step2-derms-fac', COLOR_YELLOW);
      // 繰り返し対価を受け取る
      function sendPayment() {
        if (animationId !== myId) return;
        shootOneParticle(svgEl, 'step2-derms-fac', 2000, 0, COLOR_YELLOW, {
          size: 8,
          onEnd: function () {
            if (coinCount < 3) {
              coinCount++;
              addCoin(svgEl, fac.x + (coinCount - 1) * 22 - 22, fac.y + NODE_H / 2 + 25, 10, COLOR_YELLOW, '¥');
            }
          },
        });
        phaseTimers.push(setTimeout(sendPayment, 3000));
      }
      sendPayment();
    }, 3500));
  }

  // ── フェーズ切り替え ────────────────────────────────────────
  function hideAllLabels() {
    if (!svgEl) return;
    svgEl.querySelectorAll('.conn-label, .conn-label-bg').forEach(function (e) {
      e.setAttribute('opacity', '0');
    });
  }

  function showLabelsForPhase(phaseIndex) {
    if (!svgEl) return;
    svgEl.querySelectorAll('.conn-label[data-phase="' + phaseIndex + '"], .conn-label-bg[data-phase="' + phaseIndex + '"]').forEach(function (e) {
      e.setAttribute('data-orig-opacity', e.getAttribute('data-orig-opacity') || e.getAttribute('opacity') || '1');
      e.setAttribute('opacity', e.getAttribute('data-orig-opacity') || '1');
    });
  }

  function setPhase(phaseIndex, forceRestart) {
    if (!svgEl) return;

    phaseTimers.forEach(function (t) { clearTimeout(t); });
    phaseTimers = [];
    animationId++;
    var myId = animationId;
    currentPhase = phaseIndex;

    hideAllLabels();
    showLabelsForPhase(phaseIndex);
    clearCoins();

    if (currentStep === 0) {
      if (phaseIndex === 0) runStep0Phase0(myId);
      else if (phaseIndex === 1) runStep0Phase1(myId);
      else if (phaseIndex === 2) runStep0Phase2(myId);
    } else if (currentStep === 1) {
      if (phaseIndex === 0) runStep1Phase0(myId);
      else if (phaseIndex === 1) runStep1Phase1(myId);
      else if (phaseIndex === 2) runStep1Phase2(myId);
    } else if (currentStep === 2) {
      // 3rd Stepはフェーズ0のみ
      runStep2Phase0(myId);
    }
  }

  // ── Step毎の初期化描画 ─────────────────────────────────────
  function initStep0(svg) {
    var connGroup = el('g', { id: 'layer-connections' }, svg);
    drawStep0Phase0Paths(svg, connGroup);
    drawStep0Phase1Paths(svg, connGroup);
    drawStep0Phase2Paths(svg, connGroup);

    svg.querySelectorAll('.conn-label, .conn-label-bg').forEach(function (e) {
      e.setAttribute('data-orig-opacity', e.getAttribute('opacity') || '1');
    });

    var nodeGroup = el('g', { id: 'layer-nodes' }, svg);
    drawOwners(svg, nodeGroup);
    drawOtherNodes(svg, nodeGroup, NODES_STEP0);
  }

  function initStep1(svg) {
    var connGroup = el('g', { id: 'layer-connections' }, svg);
    drawStep1Phase0Paths(svg, connGroup);
    drawStep1Phase1Paths(svg, connGroup);
    drawStep1Phase2Paths(svg, connGroup);

    svg.querySelectorAll('.conn-label, .conn-label-bg').forEach(function (e) {
      e.setAttribute('data-orig-opacity', e.getAttribute('opacity') || '1');
    });

    var nodeGroup = el('g', { id: 'layer-nodes' }, svg);
    drawOwners(svg, nodeGroup, OWNERS_STEP1_ALL);
    drawOtherNodes(svg, nodeGroup, NODES_STEP1);
  }

  function initStep2(svg) {
    var connGroup = el('g', { id: 'layer-connections' }, svg);
    drawStep2Phase0Paths(svg, connGroup);

    svg.querySelectorAll('.conn-label, .conn-label-bg').forEach(function (e) {
      e.setAttribute('data-orig-opacity', e.getAttribute('opacity') || '1');
    });

    var nodeGroup = el('g', { id: 'layer-nodes' }, svg);
    drawOwners(svg, nodeGroup);
    drawOtherNodes(svg, nodeGroup, NODES_STEP2);
  }

  // ── SVG共通初期化（クリア＋defs＋style） ────────────────────
  function initSvgBase(svg) {
    svgEl = svg;
    svg.setAttribute('viewBox', '0 0 1050 580');
    svg.innerHTML = '';

    // アニメーション停止
    phaseTimers.forEach(function (t) { clearTimeout(t); });
    phaseTimers = [];
    animationId++;
    clearParticles(svg);
    clearCoins();
    activeParticles = [];

    ensureDefs(svg);

    var style = el('style', null, svg);
    style.textContent =
      '.node { transition: filter 0.4s ease; }' +
      '.conn-path { transition: stroke 0.4s ease, stroke-width 0.4s ease; }';
  }

  // ── 初期化 ─────────────────────────────────────────────────
  function init(svg) {
    currentStep = 0;
    initSvgBase(svg);
    initStep0(svg);
  }

  // ── Step切り替え ───────────────────────────────────────────
  function setStep(stepIndex) {
    if (!svgEl) return;
    currentStep = stepIndex;
    initSvgBase(svgEl);

    if (stepIndex === 0) initStep0(svgEl);
    else if (stepIndex === 1) initStep1(svgEl);
    else if (stepIndex === 2) initStep2(svgEl);

    // フェーズ0のアニメーションを開始
    setPhase(0);
  }

  // ── グローバル公開 ─────────────────────────────────────────
  window.FlowDiagram = {
    init: init,
    setStep: setStep,
    setPhase: setPhase,
    highlightNodes: doHighlightNodes,
    clearHighlights: doClearHighlights,
  };
})();
