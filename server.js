const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/images', express.static(path.join(__dirname, 'public/images')));

// --- Database Setup ---
const db = new Database(path.join(__dirname, 'christmas.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS pairs (
    pair_id TEXT PRIMARY KEY,
    product_name TEXT NOT NULL,
    image_file TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pair_id TEXT NOT NULL,
    piece TEXT NOT NULL CHECK(piece IN ('A','B')),
    gift_code TEXT NOT NULL,
    question TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    correct_content TEXT NOT NULL,
    difficulty TEXT,
    player_name TEXT,
    chosen_answer TEXT,
    is_correct INTEGER,
    challenge_text TEXT,
    challenge_approved INTEGER DEFAULT 0,
    answered_at TEXT,
    registered_at TEXT,
    UNIQUE(pair_id, piece),
    FOREIGN KEY(pair_id) REFERENCES pairs(pair_id)
  );

  CREATE TABLE IF NOT EXISTS pair_registration (
    pair_id TEXT PRIMARY KEY,
    name_a TEXT,
    name_b TEXT,
    registered_at TEXT NOT NULL,
    device_id TEXT,
    FOREIGN KEY(pair_id) REFERENCES pairs(pair_id)
  );
`);

// --- Seed Data from JSON ---
const gameData = JSON.parse(fs.readFileSync(path.join(__dirname, 'game_data.json'), 'utf-8'));

const insertPair = db.prepare(`INSERT OR IGNORE INTO pairs (pair_id, product_name, image_file) VALUES (?, ?, ?)`);
const insertPlayer = db.prepare(`INSERT OR IGNORE INTO players (pair_id, piece, gift_code, question, option_a, option_b, option_c, option_d, correct_answer, correct_content, difficulty) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

const seedTx = db.transaction(() => {
  for (const pair of gameData) {
    insertPair.run(pair.pair_id, pair.product_name || `Cặp ${pair.pair_id}`, pair.image_file || '');
    for (const piece of ['A', 'B']) {
      if (pair.players[piece]) {
        const p = pair.players[piece];
        insertPlayer.run(
          pair.pair_id, piece, p.gift_code,
          p.question, p.options.A, p.options.B, p.options.C, p.options.D,
          p.correct_answer, p.correct_content, p.difficulty || ''
        );
      }
    }
  }
});
seedTx();

// --- Employee lookup (mã nhân viên → họ tên) ---
const employeeMap = {
  'DH001': 'Nguyễn Trung Dũng',
  'DH002': 'Bùi Thị Kim Xoạn',
  'DH003': 'Võ Thị Thanh Huyền',
  'DH006': 'Lê Thị Bích Diễm',
  'DH031': 'Bùi Kim Yến',
  'DH060': 'Nguyễn Trần Ý Anh',
  'DH097': 'Lê Thị Tuyển',
  'DH100': 'Nguyễn Ngọc Thúy Vy',
  'DH104': 'Hoàng Thị Thảo',
  'DH109': 'Đào Xuân Quyết',
  'DH113': 'Lê Minh Chính',
  'DH125': 'Huỳnh Mẫn Nhi',
  'DH128': 'Nguyễn Thùy Trúc Dương',
  'DH138': 'Trần Thị Phương Thanh',
  'DH140': 'Trần Thanh Tiến',
  'DH148': 'Tiêu Trần Nghị',
  'DH150': 'Trần Thanh Dung',
  'DH162': 'Phan Thị Thùy Ngân',
  'DH164': 'Nguyễn Hạ Lục Hà',
  'DH169': 'Nguyễn Thị Thanh Hoa',
  'DH170': 'Lê Nguyễn Mỹ Huyền',
  'DH183': 'Nguyễn Ngọc Kiều Trinh',
  'DH189': 'Nguyễn Ngọc Bảo Ngân',
  'DH205': 'Huỳnh Thị Huyền Thương',
  'DH208': 'Hoàng Huy',
  'DH209': 'Nguyễn Thị Thanh Thuỳ',
  'DH213': 'Lê Ngọc Khả Vy',
  'DH218': 'Nguyễn Thị Hiệp',
  'DH225': 'Phạm Thị Hương Giang',
  'DH226': 'Trần Thị Minh Thoa',
  'DH227': 'Huỳnh Đoàn Minh Ngọc',
  'DH228': 'Lê Hữu Hưng',
  'DH236': 'Trần Thị Thanh Thủy',
  'DH237': 'Dương Ngọc Duy',
  'DH243': 'Nguyễn Thị Tú Yên',
  'DH244': 'Nông Thị Ly',
  'DH245': 'Trần Thị Thanh Thư',
  'DH246': 'Nguyễn Hữu Thành',
  'DH249': 'Nguyễn Thị Cẩm Lìl',
  'DH257': 'Lê Minh Nhật',
  'DH258': 'Vương Hồng Nhi',
  'DH259': 'Lê Nguyễn Diễm Quyên',
  'DH261': 'Huỳnh Thị Ánh Hồng',
  'DH266': 'Phạm Võ Hoài Nam',
  'DH274': 'Nguyễn Thị Mỹ Phương',
  'DH275': 'Đinh Châu Hồng Hạnh',
  'DH276': 'Nguyễn Cao Thủy Tiên',
  'DH288': 'Lương Duy Bảo Ngọc',
  'TTS104': 'Lê Phạm Thiên Ái',
  'TTS111': 'Đỗ Bích Tâm',
  'TTS113': 'Nguyễn Thị Diễm Quỳnh',
  'TTS114': 'Lê Phương Uyên',
  'TTS115': 'Nguyễn Thị Tú Tâm',
  'TTS116': 'Nguyễn Trần Gia Huy',
  'TTS118': 'Võ Ngọc Phương Thùy',
  'TTS119': 'Huỳnh Phước Vinh',
  'TTS120': 'Nguyễn Thanh Tấn',
  'TTS121': 'Phùng Thị Ngọc Trinh',
  'TTS122': 'Phạm Võ Hồng Dung',
  'TTS125': 'Nguyễn Thị Kim Ngân',
  'TTS127': 'Trần Quốc Hoàng',
  'TTS128': 'Vương Ngọc Đan Thanh',
  'TTS129': 'Nguyễn Xuân Gia Hân',
  'TTS130': 'Nguyễn Huỳnh Thanh Sơn',
  'TTS131': 'Trần Nguyễn Mai Anh',
  'TTS132': 'Hồ Ngọc Phương Thanh',
  'TTS134': 'Nguyễn Yến Nhi',
  'TTS135': 'Nguyễn Thị Mỹ Hạnh',
  'TTS136': 'Trần Nguyên Hạ Vy',
};

// --- Challenge texts (random pool) ---
const challengeTexts = [
  "Hát một đoạn bất kỳ bài hát Giáng sinh mà bạn nhớ!",
  "Nhảy điệu Jingle Bell trong 15 giây!",
  "Đọc tên 5 sản phẩm Dh Foods trong 10 giây!",
  "Cầm sản phẩm trên mảnh ghép của bạn và giới thiệu sản phẩm như đang quay quảng cáo trong 10 giây!",
  "Gửi một lời chúc Giáng sinh có đủ ba từ: ấm áp, đồng đội và món ngon!",
  "Gửi một lời cảm ơn đến một đồng nghiệp vì một việc cụ thể họ đã giúp bạn trong năm qua!",
  "Cùng bạn ghép cặp tạo dáng quảng cáo sản phẩm trong 5 giây — bạn là người chọn dáng và đếm ngược!",
  "Tìm 2 người cùng cặp khác, 4 người nắm tay tạo vòng tròn và xoay 3 vòng!",
  "🔍 Tìm người giữ mảnh A của sản phẩm {product_name} và cùng đến gặp BTC.\n\nChọn 1 trong 2 thử thách:\n\n💍 Khác giới — Cầu hôn mảnh ghép: Quỳ một gối, giơ mảnh ghép như trao nhẫn. Người kia giả vờ bất ngờ, chìa ngón áp út nhận nhẫn. Giữ 3 giây!\n\n🐧 Cùng giới — Chim cánh cụt: Hai người ép khuỷu tay sát người, bước lạch bạch 5 bước về phía BTC rồi cúi chào!",
];

// --- SSE for real-time updates ---
const clients = new Map(); // pair_id -> Set of response objects

function sendSSE(pairId, data) {
  const pairClients = clients.get(pairId);
  if (pairClients) {
    const msg = `data: ${JSON.stringify(data)}\n\n`;
    for (const res of pairClients) {
      try {
        res.write(msg);
        if (res.flush) res.flush();
      } catch(e) { pairClients.delete(res); }
    }
  }
}

// SSE endpoint
app.get('/api/events/:pairId', (req, res) => {
  const { pairId } = req.params;
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.flushHeaders();
  res.write(`data: ${JSON.stringify({type: 'connected'})}\n\n`);

  if (!clients.has(pairId)) clients.set(pairId, new Set());
  clients.get(pairId).add(res);

  // Keepalive ping every 25 seconds to prevent proxy timeout
  const keepAlive = setInterval(() => {
    try { res.write(': keepalive\n\n'); } catch(e) { clearInterval(keepAlive); }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    const s = clients.get(pairId);
    if (s) { s.delete(res); if (s.size === 0) clients.delete(pairId); }
  });
});

// --- ADMIN SSE ---
const adminClients = new Set();

function sendAdminSSE(data) {
  const msg = `data: ${JSON.stringify(data)}\n\n`;
  for (const res of adminClients) {
    try {
      res.write(msg);
      if (res.flush) res.flush();
    } catch(e) { adminClients.delete(res); }
  }
}

app.get('/api/admin/events', (req, res) => {
  // Check admin token
  if (req.query.token !== ADMIN_TOKEN) return res.status(403).json({error: 'Forbidden'});
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.write(`data: ${JSON.stringify({type: 'connected'})}\n\n`);
  adminClients.add(res);
  req.on('close', () => adminClients.delete(res));
});

// --- Admin Token ---
const ADMIN_TOKEN = 'dhfoods-xmas-2026-admin';

function requireAdmin(req, res, next) {
  const token = req.headers['x-admin-token'] || req.query.token;
  if (token !== ADMIN_TOKEN) return res.status(403).json({ error: 'Forbidden' });
  next();
}

// ===================== EMPLOYEE LOOKUP =====================
app.get('/api/employee/:id', (req, res) => {
  const id = req.params.id.toUpperCase().trim();
  const name = employeeMap[id];
  if (name) {
    res.json({ found: true, employee_id: id, full_name: name });
  } else {
    res.json({ found: false });
  }
});

// ===================== PLAYER API =====================

// GET pair info (public - for QR scan)
app.get('/api/pair/:pairId', (req, res) => {
  const { pairId } = req.params;
  const pair = db.prepare('SELECT * FROM pairs WHERE pair_id = ?').get(pairId);
  if (!pair) return res.status(404).json({ error: 'Cặp không tồn tại' });

  const reg = db.prepare('SELECT * FROM pair_registration WHERE pair_id = ?').get(pairId);
  const playerA = db.prepare('SELECT piece, player_name, chosen_answer, is_correct, challenge_approved, answered_at FROM players WHERE pair_id = ? AND piece = ?').get(pairId, 'A');
  const playerB = db.prepare('SELECT piece, player_name, chosen_answer, is_correct, challenge_approved, answered_at FROM players WHERE pair_id = ? AND piece = ?').get(pairId, 'B');

  res.json({
    pair_id: pair.pair_id,
    product_name: pair.product_name,
    image_file: pair.image_file,
    registered: !!reg,
    name_a: reg?.name_a || '',
    name_b: reg?.name_b || '',
    player_a: playerA ? {
      piece: 'A',
      name: playerA.player_name,
      answered: !!playerA.chosen_answer,
      is_correct: playerA.is_correct,
      challenge_approved: !!playerA.challenge_approved
    } : null,
    player_b: playerB ? {
      piece: 'B',
      name: playerB.player_name,
      answered: !!playerB.chosen_answer,
      is_correct: playerB.is_correct,
      challenge_approved: !!playerB.challenge_approved
    } : null
  });
});

// POST register pair
app.post('/api/pair/:pairId/register', (req, res) => {
  const { pairId } = req.params;
  const { name_a, name_b } = req.body;

  if (!name_a || !name_b) return res.status(400).json({ error: 'Cần nhập đủ họ tên hai người' });

  const pair = db.prepare('SELECT * FROM pairs WHERE pair_id = ?').get(pairId);
  if (!pair) return res.status(404).json({ error: 'Cặp không tồn tại' });

  const existing = db.prepare('SELECT * FROM pair_registration WHERE pair_id = ?').get(pairId);
  if (existing) {
    return res.json({ success: true, already_registered: true, name_a: existing.name_a, name_b: existing.name_b });
  }

  const now = new Date().toISOString();
  db.prepare('INSERT INTO pair_registration (pair_id, name_a, name_b, registered_at) VALUES (?, ?, ?, ?)').run(pairId, name_a.trim(), name_b.trim(), now);
  db.prepare('UPDATE players SET player_name = ?, registered_at = ? WHERE pair_id = ? AND piece = ?').run(name_a.trim(), now, pairId, 'A');
  db.prepare('UPDATE players SET player_name = ?, registered_at = ? WHERE pair_id = ? AND piece = ?').run(name_b.trim(), now, pairId, 'B');

  sendAdminSSE({ type: 'registration', pair_id: pairId, name_a: name_a.trim(), name_b: name_b.trim() });
  res.json({ success: true });
});

// GET question for a player
app.get('/api/pair/:pairId/question/:piece', (req, res) => {
  const { pairId, piece } = req.params;
  if (!['A', 'B'].includes(piece)) return res.status(400).json({ error: 'Mảnh không hợp lệ' });

  const player = db.prepare('SELECT * FROM players WHERE pair_id = ? AND piece = ?').get(pairId, piece);
  if (!player) return res.status(404).json({ error: 'Không tìm thấy' });

  const reg = db.prepare('SELECT * FROM pair_registration WHERE pair_id = ?').get(pairId);
  if (!reg) return res.status(400).json({ error: 'Chưa đăng ký' });

  const result = {
    pair_id: pairId,
    piece,
    player_name: player.player_name,
    question: player.question,
    options: { A: player.option_a, B: player.option_b, C: player.option_c, D: player.option_d },
    already_answered: !!player.chosen_answer
  };

  if (player.chosen_answer) {
    result.chosen_answer = player.chosen_answer;
    result.is_correct = !!player.is_correct;
    if (player.is_correct || player.challenge_approved) {
      result.gift_code = player.gift_code;
    }
    result.challenge_approved = !!player.challenge_approved;
    if (!player.is_correct && player.challenge_text) {
      result.challenge_text = player.challenge_text;
    }
  }

  res.json(result);
});

// POST submit answer
app.post('/api/pair/:pairId/answer/:piece', (req, res) => {
  const { pairId, piece } = req.params;
  const { answer } = req.body;

  if (!['A', 'B', 'C', 'D'].includes(answer)) return res.status(400).json({ error: 'Đáp án không hợp lệ' });

  const player = db.prepare('SELECT * FROM players WHERE pair_id = ? AND piece = ?').get(pairId, piece);
  if (!player) return res.status(404).json({ error: 'Không tìm thấy' });

  // Already answered - return existing result (idempotent)
  if (player.chosen_answer) {
    const result = {
      success: true,
      already_answered: true,
      chosen_answer: player.chosen_answer,
      is_correct: !!player.is_correct,
      challenge_approved: !!player.challenge_approved
    };
    if (player.is_correct || player.challenge_approved) {
      result.gift_code = player.gift_code;
    }
    if (!player.is_correct && player.challenge_text) {
      result.challenge_text = player.challenge_text;
    }
    return res.json(result);
  }

  const isCorrect = answer === player.correct_answer;
  const now = new Date().toISOString();

  // Assign random challenge text if wrong
  let challengeText = null;
  if (!isCorrect) {
    challengeText = challengeTexts[Math.floor(Math.random() * challengeTexts.length)];
    // Replace {product_name} placeholder with a random product name from pairs table
    if (challengeText.includes('{product_name}')) {
      const allProducts = db.prepare('SELECT product_name FROM pairs').all();
      if (allProducts.length > 0) {
        const randomProduct = allProducts[Math.floor(Math.random() * allProducts.length)];
        challengeText = challengeText.replace('{product_name}', randomProduct.product_name);
      }
    }
  }

  db.prepare('UPDATE players SET chosen_answer = ?, is_correct = ?, challenge_text = ?, answered_at = ? WHERE pair_id = ? AND piece = ?')
    .run(answer, isCorrect ? 1 : 0, challengeText, now, pairId, piece);

  const result = {
    success: true,
    chosen_answer: answer,
    is_correct: isCorrect,
    challenge_approved: false
  };

  if (isCorrect) {
    result.gift_code = player.gift_code;
  }

  // Notify via SSE
  sendSSE(pairId, { type: 'answer_submitted', piece, is_correct: isCorrect });
  sendAdminSSE({ type: 'answer', pair_id: pairId, piece, answer, is_correct: isCorrect });

  res.json(result);
});

// POST reveal challenge (player requests to see challenge)
app.post('/api/pair/:pairId/reveal-challenge/:piece', (req, res) => {
  const { pairId, piece } = req.params;
  const player = db.prepare('SELECT * FROM players WHERE pair_id = ? AND piece = ?').get(pairId, piece);
  if (!player) return res.status(404).json({ error: 'Không tìm thấy' });
  if (!player.chosen_answer || player.is_correct) return res.status(400).json({ error: 'Không cần thử thách' });

  res.json({ challenge_text: player.challenge_text });
});

// GET summary for pair
app.get('/api/pair/:pairId/summary', (req, res) => {
  const { pairId } = req.params;
  const pair = db.prepare('SELECT * FROM pairs WHERE pair_id = ?').get(pairId);
  if (!pair) return res.status(404).json({ error: 'Cặp không tồn tại' });

  const reg = db.prepare('SELECT * FROM pair_registration WHERE pair_id = ?').get(pairId);
  const playerA = db.prepare('SELECT * FROM players WHERE pair_id = ? AND piece = ?').get(pairId, 'A');
  const playerB = db.prepare('SELECT * FROM players WHERE pair_id = ? AND piece = ?').get(pairId, 'B');

  const buildPlayerSummary = (p) => {
    if (!p) return null;
    const r = {
      piece: p.piece,
      name: p.player_name,
      answered: !!p.chosen_answer,
      is_correct: !!p.is_correct,
      challenge_approved: !!p.challenge_approved
    };
    if (p.is_correct || p.challenge_approved) {
      r.gift_code = p.gift_code;
    }
    if (!p.is_correct && p.chosen_answer) {
      r.challenge_text = p.challenge_text;
    }
    return r;
  };

  res.json({
    pair_id: pairId,
    product_name: pair.product_name,
    registered: !!reg,
    name_a: reg?.name_a,
    name_b: reg?.name_b,
    player_a: buildPlayerSummary(playerA),
    player_b: buildPlayerSummary(playerB)
  });
});

// ===================== ADMIN API =====================

// GET all players data
app.get('/api/admin/dashboard', requireAdmin, (req, res) => {
  const players = db.prepare(`
    SELECT p.*, pr.product_name, reg.name_a, reg.name_b, reg.registered_at as reg_time
    FROM players p
    JOIN pairs pr ON p.pair_id = pr.pair_id
    LEFT JOIN pair_registration reg ON p.pair_id = reg.pair_id
    ORDER BY p.pair_id, p.piece
  `).all();

  const totalRegistered = db.prepare('SELECT COUNT(*) as c FROM pair_registration').get().c;
  const totalAnswered = db.prepare('SELECT COUNT(*) as c FROM players WHERE chosen_answer IS NOT NULL').get().c;
  const totalWaitingChallenge = db.prepare('SELECT COUNT(*) as c FROM players WHERE is_correct = 0 AND chosen_answer IS NOT NULL AND challenge_approved = 0').get().c;
  const totalGiftRevealed = db.prepare('SELECT COUNT(*) as c FROM players WHERE (is_correct = 1 OR challenge_approved = 1)').get().c;

  res.json({
    stats: {
      total_players: 70,
      registered: totalRegistered * 2,
      answered: totalAnswered,
      waiting_challenge: totalWaitingChallenge,
      gift_revealed: totalGiftRevealed
    },
    players: players.map(p => ({
      pair_id: p.pair_id,
      product_name: p.product_name,
      piece: p.piece,
      player_name: p.player_name || '',
      gift_code: p.gift_code,
      question: p.question,
      chosen_answer: p.chosen_answer || '',
      chosen_content: p.chosen_answer ? p[`option_${p.chosen_answer.toLowerCase()}`] : '',
      correct_answer: p.correct_answer,
      correct_content: p.correct_content,
      is_correct: p.is_correct,
      challenge_text: p.challenge_text || '',
      challenge_approved: !!p.challenge_approved,
      answered_at: p.answered_at,
      registered: !!p.reg_time,
      gift_status: !p.chosen_answer ? 'Chưa trả lời' :
        (p.is_correct ? 'Đã mở mã' :
          (p.challenge_approved ? 'Đã mở mã' : 'Chờ thử thách'))
    }))
  });
});

// POST approve challenge
app.post('/api/admin/approve/:pairId/:piece', requireAdmin, (req, res) => {
  const { pairId, piece } = req.params;

  const player = db.prepare('SELECT * FROM players WHERE pair_id = ? AND piece = ?').get(pairId, piece);
  if (!player) return res.status(404).json({ error: 'Không tìm thấy' });
  if (player.is_correct) return res.status(400).json({ error: 'Người này đã trả lời đúng' });
  if (!player.chosen_answer) return res.status(400).json({ error: 'Chưa trả lời' });

  // Idempotent - if already approved, just return success
  if (player.challenge_approved) {
    return res.json({ success: true, already_approved: true, gift_code: player.gift_code });
  }

  db.prepare('UPDATE players SET challenge_approved = 1 WHERE pair_id = ? AND piece = ?').run(pairId, piece);

  // Notify player via SSE
  sendSSE(pairId, {
    type: 'challenge_approved',
    piece,
    gift_code: player.gift_code
  });

  sendAdminSSE({ type: 'challenge_approved', pair_id: pairId, piece });

  res.json({ success: true, gift_code: player.gift_code });
});

// POST reset game - clear all player progress, keep questions & gift codes
// GET attendance - cross-reference employees with registered players
app.get('/api/admin/attendance', requireAdmin, (req, res) => {
  // Get all registered player names
  const registeredPlayers = db.prepare(
    'SELECT player_name FROM players WHERE player_name IS NOT NULL'
  ).all().map(r => r.player_name.trim());

  const registeredSet = new Set(registeredPlayers);

  // Build attendance list from employeeMap
  const attendance = Object.entries(employeeMap).map(([id, name]) => ({
    employee_id: id,
    full_name: name,
    joined: registeredSet.has(name)
  }));

  // Sort: not joined first, then by employee_id
  attendance.sort((a, b) => {
    if (a.joined !== b.joined) return a.joined ? 1 : -1;
    return a.employee_id.localeCompare(b.employee_id);
  });

  const total = attendance.length;
  const joinedCount = attendance.filter(e => e.joined).length;

  res.json({
    total,
    joined: joinedCount,
    not_joined: total - joinedCount,
    employees: attendance
  });
});

app.post('/api/admin/reset', requireAdmin, (req, res) => {
  const resetTx = db.transaction(() => {
    // Clear player progress (keep question data and gift codes)
    db.prepare(`UPDATE players SET
      player_name = NULL,
      chosen_answer = NULL,
      is_correct = NULL,
      challenge_approved = 0,
      answered_at = NULL,
      registered_at = NULL
    `).run();

    // Clear all registrations
    db.prepare('DELETE FROM pair_registration').run();
  });

  resetTx();

  // Notify all admin clients
  sendAdminSSE({ type: 'game_reset' });

  res.json({ success: true, message: 'Game đã được reset thành công!' });
});

// ===================== SERVE FRONTEND =====================
// No-cache headers for HTML files to prevent stale mobile cache
app.use((req, res, next) => {
  if (req.path.endsWith('.html') || req.path === '/' || req.path === '/admin' || req.path.startsWith('/pair/')) {
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
  }
  next();
});

app.use(express.static(path.join(__dirname, 'public')));

// Player page - catch /pair/:id
app.get('/pair/:pairId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'player.html'));
});

// Admin page
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Fallback
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'player.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Christmas Perfect Match server running on port ${PORT}`);
  console.log(`Player: http://localhost:${PORT}/pair/01`);
  console.log(`Admin:  http://localhost:${PORT}/admin?token=${ADMIN_TOKEN}`);
});
