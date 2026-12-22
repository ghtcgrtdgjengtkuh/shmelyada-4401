(function (global) {
  'use strict';

  var EMPTY = 0, PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  var WHITE = 1, BLACK = -1;
  var DOUBLE = 1, EP = 2, CASTLE = 3;
  var MATE = 100000;

  var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  var KNIGHT_D = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  var BISHOP_D = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  var ROOK_D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var KING_D = BISHOP_D.concat(ROOK_D);

  var CHAR_TO_PIECE = { p: PAWN, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: KING };

  var CASTLE_MASK = new Int8Array(64).fill(15);
  CASTLE_MASK[4] = 12;
  CASTLE_MASK[7] = 14;
  CASTLE_MASK[0] = 13;
  CASTLE_MASK[60] = 3;
  CASTLE_MASK[63] = 11;
  CASTLE_MASK[56] = 7;

  var VAL = [0, 100, 320, 330, 500, 900, 0];

  var PAWN_T = [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0
  ];
  var KNIGHT_T = [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50
  ];
  var BISHOP_T = [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20
  ];
  var ROOK_T = [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0
  ];
  var QUEEN_T = [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20
  ];
  var KING_MID_T = [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20
  ];
  var KING_END_T = [
    -50, -40, -30, -20, -20, -30, -40, -50,
    -30, -20, -10, 0, 0, -10, -20, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -30, 0, 0, 0, 0, -30, -30,
    -50, -30, -30, -30, -30, -30, -30, -50
  ];

  function flipIdx(i) { return i ^ 56; }

  var PST_W = [], PST_B = [], KING_END_W = new Float32Array(64), KING_END_B = new Float32Array(64);
  (function initTables() {
    var src = [null, PAWN_T, KNIGHT_T, BISHOP_T, ROOK_T, QUEEN_T, KING_MID_T];
    for (var p = 1; p <= 6; p++) {
      PST_W[p] = new Float32Array(64);
      PST_B[p] = new Float32Array(64);
      for (var i = 0; i < 64; i++) {
        PST_W[p][i] = src[p][flipIdx(i)];
        PST_B[p][i] = src[p][i];
        if (p === KING) {
          KING_END_W[i] = KING_END_T[flipIdx(i)];
          KING_END_B[i] = KING_END_T[i];
        }
      }
    }
  })();

  function parseFen(fen) {
    var parts = fen.trim().split(/\s+/);
    var b = new Int8Array(64);
    var rows = parts[0].split('/');
    for (var r = 0; r < 8; r++) {
      var row = rows[r];
      var f = 0;
      var rank = 7 - r;
      for (var k = 0; k < row.length; k++) {
        var ch = row[k];
        if (ch >= '1' && ch <= '8') {
          f += +ch;
        } else {
          var lower = ch.toLowerCase();
          var pt = CHAR_TO_PIECE[lower];
          b[rank * 8 + f] = ch === lower ? -pt : pt;
          f++;
        }
      }
    }
    var st = {
      b: b,
      side: parts[1] === 'b' ? BLACK : WHITE,
      castling: 0,
      ep: -1,
      half: 0,
      full: 1
    };
    var cs = parts[2] || '-';
    if (cs.indexOf('K') >= 0) st.castling |= 1;
    if (cs.indexOf('Q') >= 0) st.castling |= 2;
    if (cs.indexOf('k') >= 0) st.castling |= 4;
    if (cs.indexOf('q') >= 0) st.castling |= 8;
    var eps = parts[3] || '-';
    if (eps !== '-' && eps.length === 2) {
      st.ep = (eps.charCodeAt(1) - 49) * 8 + (eps.charCodeAt(0) - 97);
    }
    st.half = parts[4] ? +parts[4] : 0;
    st.full = parts[5] ? +parts[5] : 1;
    return st;
  }

  function cloneState(st) {
    return {
      b: Int8Array.from(st.b),
      side: st.side,
      castling: st.castling,
      ep: st.ep,
      half: st.half,
      full: st.full
    };
  }

  function findKing(b, side) {
    for (var i = 0; i < 64; i++) if (b[i] === side * KING) return i;
    return -1;
  }

  function isAttacked(st, sq, by) {
    var b = st.b;
    var f = sq & 7, r = sq >> 3;
    var pr = r - by;
    if (pr >= 0 && pr < 8) {
      for (var df = -1; df <= 1; df += 2) {
        var pf = f + df;
        if (pf >= 0 && pf < 8 && b[pr * 8 + pf] === by * PAWN) return true;
      }
    }
    for (var i = 0; i < 8; i++) {
      var d = KNIGHT_D[i];
      var nf = f + d[0], nr = r + d[1];
      if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8 && b[nr * 8 + nf] === by * KNIGHT) return true;
    }
    for (var j = 0; j < 8; j++) {
      var kd = KING_D[j];
      var kf = f + kd[0], kr = r + kd[1];
      if (kf >= 0 && kf < 8 && kr >= 0 && kr < 8 && b[kr * 8 + kf] === by * KING) return true;
    }
    for (var m = 0; m < 4; m++) {
      var bd = BISHOP_D[m];
      var bf = f + bd[0], br = r + bd[1];
      while (bf >= 0 && bf < 8 && br >= 0 && br < 8) {
        var bp = b[br * 8 + bf];
        if (bp !== 0) {
          if (bp === by * BISHOP || bp === by * QUEEN) return true;
          break;
        }
        bf += bd[0];
        br += bd[1];
      }
    }
    for (var n = 0; n < 4; n++) {
      var rd = ROOK_D[n];
      var rf = f + rd[0], rr = r + rd[1];
      while (rf >= 0 && rf < 8 && rr >= 0 && rr < 8) {
        var rp = b[rr * 8 + rf];
        if (rp !== 0) {
          if (rp === by * ROOK || rp === by * QUEEN) return true;
          break;
        }
        rf += rd[0];
        rr += rd[1];
      }
    }
    return false;
  }

  function inCheck(st, side) {
    var k = findKing(st.b, side);
    return k >= 0 && isAttacked(st, k, -side);
  }

  function pseudoMoves(st, capturesOnly) {
    var b = st.b, side = st.side, moves = [];
    function add(from, to, promo, type) {
      var cap = b[to];
      if (capturesOnly && !cap && !promo && type !== EP) return;
      moves.push({ from: from, to: to, promo: promo || 0, type: type || 0 });
    }
    for (var from = 0; from < 64; from++) {
      var p = b[from];
      if (p === 0) continue;
      if ((p > 0 ? 1 : -1) !== side) continue;
      var t = p > 0 ? p : -p;
      var f = from & 7, r = from >> 3;
      if (t === PAWN) {
        var dir = side;
        var startR = side === 1 ? 1 : 6;
        var promoR = side === 1 ? 7 : 0;
        var to = from + dir * 8;
        if (to >= 0 && to < 64 && !b[to]) {
          if ((to >> 3) === promoR) {
            add(from, to, QUEEN, 0);
            add(from, to, ROOK, 0);
            add(from, to, BISHOP, 0);
            add(from, to, KNIGHT, 0);
          } else {
            add(from, to, 0, 0);
            var to2 = from + dir * 16;
            if (r === startR && !b[to2]) add(from, to2, 0, DOUBLE);
          }
        }
        for (var df = -1; df <= 1; df += 2) {
          var nf = f + df;
          if (nf < 0 || nf > 7) continue;
          var cto = from + dir * 8 + df;
          if (cto < 0 || cto > 63) continue;
          var cap = b[cto];
          if (cap && ((cap > 0 ? 1 : -1) !== side)) {
            if ((cto >> 3) === promoR) {
              add(from, cto, QUEEN, 0);
              add(from, cto, ROOK, 0);
              add(from, cto, BISHOP, 0);
              add(from, cto, KNIGHT, 0);
            } else {
              add(from, cto, 0, 0);
            }
          } else if (!cap && cto === st.ep) {
            add(from, cto, 0, EP);
          }
        }
      } else if (t === KNIGHT || t === KING) {
        var dirs = t === KNIGHT ? KNIGHT_D : KING_D;
        for (var i = 0; i < dirs.length; i++) {
          var nf2 = f + dirs[i][0], nr2 = r + dirs[i][1];
          if (nf2 < 0 || nf2 > 7 || nr2 < 0 || nr2 > 7) continue;
          var to3 = nr2 * 8 + nf2;
          var cap2 = b[to3];
          if (cap2 === 0 || (cap2 > 0 ? 1 : -1) !== side) add(from, to3, 0, 0);
        }
      } else {
        var sd = t === BISHOP ? BISHOP_D : (t === ROOK ? ROOK_D : KING_D);
        for (var j = 0; j < sd.length; j++) {
          var sf = f + sd[j][0], sr = r + sd[j][1];
          while (sf >= 0 && sf < 8 && sr >= 0 && sr < 8) {
            var sto = sr * 8 + sf;
            var scap = b[sto];
            if (!scap) {
              add(from, sto, 0, 0);
            } else {
              if ((scap > 0 ? 1 : -1) !== side) add(from, sto, 0, 0);
              break;
            }
            sf += sd[j][0];
            sr += sd[j][1];
          }
        }
      }
    }
    if (!capturesOnly) {
      if (side === WHITE) {
        if ((st.castling & 1) && b[5] === 0 && b[6] === 0 && b[4] === KING && b[7] === ROOK &&
            !isAttacked(st, 4, BLACK) && !isAttacked(st, 5, BLACK) && !isAttacked(st, 6, BLACK)) {
          moves.push({ from: 4, to: 6, promo: 0, type: CASTLE });
        }
        if ((st.castling & 2) && b[1] === 0 && b[2] === 0 && b[3] === 0 && b[4] === KING && b[0] === ROOK &&
            !isAttacked(st, 4, BLACK) && !isAttacked(st, 3, BLACK) && !isAttacked(st, 2, BLACK)) {
          moves.push({ from: 4, to: 2, promo: 0, type: CASTLE });
        }
      } else {
        if ((st.castling & 4) && b[61] === 0 && b[62] === 0 && b[60] === -KING && b[63] === -ROOK &&
            !isAttacked(st, 60, WHITE) && !isAttacked(st, 61, WHITE) && !isAttacked(st, 62, WHITE)) {
          moves.push({ from: 60, to: 62, promo: 0, type: CASTLE });
        }
        if ((st.castling & 8) && b[57] === 0 && b[58] === 0 && b[59] === 0 && b[60] === -KING && b[56] === -ROOK &&
            !isAttacked(st, 60, WHITE) && !isAttacked(st, 59, WHITE) && !isAttacked(st, 58, WHITE)) {
          moves.push({ from: 60, to: 58, promo: 0, type: CASTLE });
        }
      }
    }
    return moves;
  }

  function makeMove(st, m) {
    var b = st.b, side = st.side;
    var p = b[m.from];
    var undo = {
      cap: b[m.to],
      ep: st.ep,
      castling: st.castling,
      half: st.half,
      epCapSq: -1,
      epCap: 0
    };
    if (m.type === EP) {
      var capSq = m.to - side * 8;
      undo.epCapSq = capSq;
      undo.epCap = b[capSq];
      b[capSq] = 0;
    }
    if (m.type === CASTLE) {
      if (m.to === 6) { b[5] = b[7]; b[7] = 0; }
      else if (m.to === 2) { b[3] = b[0]; b[0] = 0; }
      else if (m.to === 62) { b[61] = b[63]; b[63] = 0; }
      else if (m.to === 58) { b[59] = b[56]; b[56] = 0; }
    }
    b[m.from] = 0;
    b[m.to] = m.promo ? side * m.promo : p;
    st.castling &= CASTLE_MASK[m.from] & CASTLE_MASK[m.to];
    st.ep = m.type === DOUBLE ? m.from + side * 8 : -1;
    var ptype = p > 0 ? p : -p;
    st.half = (ptype === PAWN || undo.cap || m.type === EP) ? 0 : st.half + 1;
    st.side = -side;
    if (side === BLACK) st.full++;
    return undo;
  }

  function unmakeMove(st, m, undo) {
    var b = st.b;
    st.side = -st.side;
    var side = st.side;
    if (side === BLACK) st.full--;
    var p = b[m.to];
    b[m.from] = m.promo ? side * PAWN : p;
    b[m.to] = 0;
    if (m.type === EP) {
      b[undo.epCapSq] = undo.epCap;
    } else if (undo.cap) {
      b[m.to] = undo.cap;
    }
    if (m.type === CASTLE) {
      if (m.to === 6) { b[7] = b[5]; b[5] = 0; }
      else if (m.to === 2) { b[0] = b[3]; b[3] = 0; }
      else if (m.to === 62) { b[63] = b[61]; b[61] = 0; }
      else if (m.to === 58) { b[56] = b[59]; b[59] = 0; }
    }
    st.ep = undo.ep;
    st.castling = undo.castling;
    st.half = undo.half;
  }

  function legalMoves(st, capturesOnly) {
    var ms = pseudoMoves(st, !!capturesOnly);
    var out = [];
    var us = st.side;
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      var undo = makeMove(st, m);
      var k = findKing(st.b, us);
      if (k < 0 || !isAttacked(st, k, -us)) out.push(m);
      unmakeMove(st, m, undo);
    }
    return out;
  }

  function evaluate(st) {
    var b = st.b;
    var i, p, t;
    var np = 0, wb = 0, bb = 0;
    for (i = 0; i < 64; i++) {
      p = b[i];
      if (!p) continue;
      t = p > 0 ? p : -p;
      if (t > PAWN && t < KING) np += VAL[t];
      if (t === BISHOP) { if (p > 0) wb++; else bb++; }
    }
    var endgame = np <= 2400;
    var score = 0;
    for (i = 0; i < 64; i++) {
      p = b[i];
      if (!p) continue;
      t = p > 0 ? p : -p;
      var v;
      if (t === KING) {
        v = endgame ? (p > 0 ? KING_END_W[i] : KING_END_B[i]) : (p > 0 ? PST_W[KING][i] : PST_B[KING][i]);
      } else {
        v = p > 0 ? PST_W[t][i] : PST_B[t][i];
      }
      var s = VAL[t] + v;
      score += p > 0 ? s : -s;
    }
    if (wb >= 2) score += 35;
    if (bb >= 2) score -= 35;
    return st.side === WHITE ? score : -score;
  }

  function insufficientMaterial(b) {
    var w = { p: 0, n: 0, b: 0, o: 0 };
    var bl = { p: 0, n: 0, b: 0, o: 0 };
    for (var i = 0; i < 64; i++) {
      var p = b[i];
      if (!p) continue;
      var t = p > 0 ? p : -p;
      var side = p > 0 ? w : bl;
      if (t === PAWN) side.p++;
      else if (t === KNIGHT) side.n++;
      else if (t === BISHOP) side.b++;
      else if (t !== KING) side.o++;
    }
    if (w.p || bl.p || w.o || bl.o) return false;
    var wn = w.n + w.b, bn = bl.n + bl.b;
    if (wn === 0 && bn === 0) return true;
    if (wn <= 1 && bn === 0) return true;
    if (bn <= 1 && wn === 0) return true;
    return false;
  }

  var killers = new Int32Array(128);

  function moveKey(m) {
    return m.from | (m.to << 6) | (m.promo << 12);
  }

  function scoreMove(st, m, ply) {
    var b = st.b;
    var s = 0;
    var victim = m.type === EP ? PAWN : (b[m.to] ? Math.abs(b[m.to]) : 0);
    if (victim) s += 1000000 + victim * 100 - Math.abs(b[m.from]);
    if (m.promo) s += 900000 + m.promo * 1000;
    if (m.type === CASTLE) s += 6000;
    if (!victim && !m.promo && ply < 64) {
      var k = moveKey(m);
      if (k === killers[ply * 2]) s += 4000;
      else if (k === killers[ply * 2 + 1]) s += 3000;
    }
    return s;
  }

  var nodes = 0, deadline = 0, aborted = false;

  function timeUp() {
    return performance.now() > deadline;
  }

  function quiesce(st, alpha, beta, ply) {
    if (aborted) return 0;
    nodes++;
    if ((nodes & 1023) === 0 && timeUp()) { aborted = true; return 0; }
    var stand = evaluate(st);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    var ms = legalMoves(st, true);
    if (!ms.length) return alpha;
    var scored = [];
    for (var i = 0; i < ms.length; i++) scored.push([scoreMove(st, ms[i], ply), ms[i]]);
    scored.sort(function (a, b) { return b[0] - a[0]; });
    for (var j = 0; j < scored.length; j++) {
      var m = scored[j][1];
      var victim = m.type === EP ? PAWN : (st.b[m.to] ? Math.abs(st.b[m.to]) : 0);
      if (victim && stand + VAL[victim] + 180 < alpha) continue;
      var undo = makeMove(st, m);
      var sc = -quiesce(st, -beta, -alpha, ply + 1);
      unmakeMove(st, m, undo);
      if (aborted) return 0;
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }

  function negamax(st, depth, alpha, beta, ply) {
    if (aborted) return 0;
    nodes++;
    if ((nodes & 1023) === 0 && timeUp()) { aborted = true; return 0; }
    if (st.half >= 100) return 0;
    if (depth <= 0) return quiesce(st, alpha, beta, ply);
    var ms = legalMoves(st);
    if (!ms.length) return inCheck(st, st.side) ? -MATE + ply : 0;
    var scored = [];
    for (var i = 0; i < ms.length; i++) scored.push([scoreMove(st, ms[i], ply), ms[i]]);
    scored.sort(function (a, b) { return b[0] - a[0]; });
    var best = -Infinity;
    for (var j = 0; j < scored.length; j++) {
      var m = scored[j][1];
      var undo = makeMove(st, m);
      var sc = -negamax(st, depth - 1, -beta, -alpha, ply + 1);
      unmakeMove(st, m, undo);
      if (aborted) return 0;
      if (sc > best) best = sc;
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) {
        if (!st.b[m.to] && !m.promo && ply < 64) {
          var k = moveKey(m);
          if (killers[ply * 2] !== k) {
            killers[ply * 2 + 1] = killers[ply * 2];
            killers[ply * 2] = k;
          }
        }
        return beta;
      }
    }
    return best;
  }

  function findBestMove(state, opts) {
    opts = opts || {};
    var maxDepth = opts.maxDepth || 6;
    var timeMs = opts.timeMs || 1600;
    var st = cloneState(state);
    nodes = 0;
    aborted = false;
    killers.fill(0);
    deadline = performance.now() + timeMs;
    var root = legalMoves(st);
    if (!root.length) return null;
    var best = root[0], bestScore = 0, pvKey = 0;
    var reached = 0;
    for (var d = 1; d <= maxDepth; d++) {
      var alpha = -Infinity;
      var localBest = null, localScore = -Infinity;
      var rootScored = [];
      for (var i = 0; i < root.length; i++) {
        var mm = root[i];
        var bonus = moveKey(mm) === pvKey ? 1e9 : 0;
        rootScored.push([bonus + scoreMove(st, mm, 0), mm]);
      }
      rootScored.sort(function (a, b) { return b[0] - a[0]; });
      for (var j = 0; j < rootScored.length; j++) {
        var m = rootScored[j][1];
        var undo = makeMove(st, m);
        var sc = -negamax(st, d - 1, -Infinity, -alpha, 1);
        unmakeMove(st, m, undo);
        if (aborted) break;
        if (sc > localScore) { localScore = sc; localBest = m; }
        if (sc > alpha) alpha = sc;
      }
      if (localBest && (!aborted || best === null)) {
        best = localBest;
        bestScore = localScore;
        pvKey = moveKey(best);
        reached = d;
      }
      if (aborted) break;
      if (bestScore > MATE - 1000) break;
    }
    return { move: best, score: bestScore, depth: reached, nodes: nodes };
  }

  function perft(st, depth) {
    if (depth === 0) return 1;
    var ms = legalMoves(st);
    var n = 0;
    for (var i = 0; i < ms.length; i++) {
      var undo = makeMove(st, ms[i]);
      n += perft(st, depth - 1);
      unmakeMove(st, ms[i], undo);
    }
    return n;
  }

  function gameStatus(st) {
    var ms = legalMoves(st);
    if (!ms.length) return inCheck(st, st.side) ? (st.side === WHITE ? 'mate_black' : 'mate_white') : 'stalemate';
    if (st.half >= 100) return 'draw50';
    if (insufficientMaterial(st.b)) return 'insufficient';
    return inCheck(st, st.side) ? 'check' : 'ok';
  }

  var api = {
    WHITE: WHITE, BLACK: BLACK,
    PAWN: PAWN, KNIGHT: KNIGHT, BISHOP: BISHOP, ROOK: ROOK, QUEEN: QUEEN, KING: KING,
    START_FEN: START_FEN,
    parseFen: parseFen,
    cloneState: cloneState,
    legalMoves: legalMoves,
    makeMove: makeMove,
    unmakeMove: unmakeMove,
    inCheck: inCheck,
    isAttacked: isAttacked,
    evaluate: evaluate,
    findBestMove: findBestMove,
    perft: perft,
    gameStatus: gameStatus,
    moveKey: moveKey
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.ChessEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
