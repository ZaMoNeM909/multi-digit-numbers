/* Игра «Образование многозначных чисел».
   Использует Num и createGame из common.js (с безопасными запасными вариантами).
   Всё находится внутри IIFE — глобальных переменных не создаётся. */
(function () {
  'use strict';

  /* ---------- Доступ к общим помощникам ---------- */
  var N = (typeof Num !== 'undefined' && Num) ? Num : {};

  function rand(min, max) {
    if (typeof N.rand === 'function') {
      try { var r = N.rand(min, max); if (typeof r === 'number' && r >= min && r <= max) return r; } catch (e) {}
    }
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Запись числа с пробелом между классами: 30 405
  function fmt(n) {
    if (typeof N.format === 'function') {
      try { var s = N.format(n); if (typeof s === 'string' && s) return s; } catch (e) {}
    }
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  /* ---------- Названия разрядов (справа налево) ---------- */
  var RANKS = [
    { full: 'единицы', short: 'ед.' },
    { full: 'десятки', short: 'дес.' },
    { full: 'сотни', short: 'сот.' },
    { full: 'единицы тысяч', short: 'ед. тыс.' },
    { full: 'десятки тысяч', short: 'дес. тыс.' },
    { full: 'сотни тысяч', short: 'сот. тыс.' }
  ];

  // Количество разрядов в зависимости от уровня
  var LEVELS = {
    1: { min: 4, max: 4, name: 'Уровень 1 (четырёхзначные)' },
    2: { min: 4, max: 5, name: 'Уровень 2 (до пятизначных)' },
    3: { min: 5, max: 6, name: 'Уровень 3 (до шестизначных)' }
  };

  /* ---------- Генерация чисел ---------- */
  // Возвращает массив цифр (старший разряд первым)
  function genDigits(level) {
    var cfg = LEVELS[level] || LEVELS[1];
    var len = rand(cfg.min, cfg.max);
    var d = [rand(1, 9)];
    for (var i = 1; i < len; i++) d.push(rand(1, 9));
    // Примерно в половине случаев — нули внутри числа
    if (Math.random() < 0.55 && len >= 3) {
      var zeros = len >= 5 ? rand(1, 2) : 1;
      var inner = [];
      for (var k = 1; k < len - 1; k++) inner.push(k);
      inner = shuffle(inner).slice(0, zeros);
      inner.forEach(function (p) { d[p] = 0; });
    }
    // Иногда ноль в конце
    if (Math.random() < 0.2) d[len - 1] = 0;
    return d;
  }

  function digitsToNum(d) { return parseInt(d.join(''), 10); }

  // Разрядный состав: «3 дес. тыс. 4 сот. 5 ед.»
  function composition(d) {
    var parts = [];
    var len = d.length;
    for (var i = 0; i < len; i++) {
      if (d[i] !== 0) parts.push(d[i] + ' ' + RANKS[len - 1 - i].short);
    }
    return parts.join(' ');
  }

  // Варианты-ловушки: перестановка или удаление разряда, без дубликатов
  function distractors(d, count) {
    var correct = digitsToNum(d);
    var set = {};
    var list = [];
    function add(arr) {
      if (arr.length < 2 || arr[0] === 0) return;
      var n = digitsToNum(arr);
      if (n === correct || set[n]) return;
      set[n] = true;
      list.push(n);
    }
    // Удаление разряда (особенно нулей — типичная ошибка)
    for (var i = 0; i < d.length; i++) {
      var r = d.slice(); r.splice(i, 1); add(r);
    }
    // Перестановки соседних и любых двух разрядов
    for (var a = 0; a < d.length; a++) {
      for (var b = a + 1; b < d.length; b++) {
        if (d[a] === d[b]) continue;
        var s = d.slice(); var t = s[a]; s[a] = s[b]; s[b] = t; add(s);
      }
    }
    // Ставим в начало ошибки с удалением нуля, остальное перемешиваем
    var zeroDrop = [];
    d.forEach(function (x, i) {
      if (x === 0) { var r2 = d.slice(); r2.splice(i, 1); if (r2[0] !== 0) zeroDrop.push(digitsToNum(r2)); }
    });
    var first = list.filter(function (n) { return zeroDrop.indexOf(n) !== -1; });
    var rest = shuffle(list.filter(function (n) { return zeroDrop.indexOf(n) === -1; }));
    return shuffle(first.slice(0, 1)).concat(rest).slice(0, count);
  }

  /* ---------- Корневой элемент ---------- */
  var root = document.getElementById('game') ||
    document.querySelector('[data-game="obrazovanie"]') ||
    document.querySelector('[data-game]') ||
    document.querySelector('main') ||
    document.body;

  /* ---------- Подключение к createGame ---------- */
  var game = null;
  if (typeof createGame === 'function') {
    try {
      game = createGame({
        id: 'obrazovanie',
        title: 'Образование многозначных чисел',
        root: root
      }) || null;
    } catch (e) { game = null; }
  }

  /* ---------- Стили (с префиксом obr-) ---------- */
  var style = document.createElement('style');
  style.textContent = [
    '.obr{max-width:900px;margin:0 auto;padding:12px;font-family:inherit}',
    '.obr-bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:12px}',
    '.obr-btn{font:inherit;font-size:1rem;padding:8px 14px;border-radius:12px;border:2px solid #4a7bd0;background:#fff;color:#234;cursor:pointer;transition:transform .1s}',
    '.obr-btn:hover{transform:translateY(-1px)}',
    '.obr-btn.active{background:#4a7bd0;color:#fff}',
    '.obr-btn.main{background:#2e9e5b;border-color:#2e9e5b;color:#fff;font-size:1.15rem;padding:10px 22px}',
    '.obr-task{text-align:center;font-size:1.35rem;margin:14px 0;line-height:1.5}',
    '.obr-big{display:inline-block;font-size:2.1rem;font-weight:700;color:#c0392b;letter-spacing:1px}',
    '.obr-score{text-align:center;font-size:1rem;color:#555;margin-bottom:6px}',
    '.obr-abacus{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin:10px 0}',
    '.obr-class{display:flex;flex-direction:column;align-items:center;border:2px dashed #b8c8e8;border-radius:14px;padding:6px}',
    '.obr-class-title{font-size:.85rem;color:#4a7bd0;margin-bottom:4px}',
    '.obr-cols{display:flex;gap:6px}',
    '.obr-col{display:flex;flex-direction:column;align-items:center;width:74px;background:#f4f8ff;border:2px solid #cfdcf3;border-radius:12px;padding:6px 2px}',
    '.obr-col.wrong{border-color:#e74c3c;background:#fdecea}',
    '.obr-col.right{border-color:#2e9e5b;background:#e8f7ee}',
    '.obr-rank{font-size:.75rem;text-align:center;min-height:2.2em;color:#345}',
    '.obr-val{font-size:2rem;font-weight:700;margin:4px 0;color:#234}',
    '.obr-arrow{font:inherit;width:44px;height:36px;border-radius:10px;border:none;background:#4a7bd0;color:#fff;font-size:1.1rem;cursor:pointer}',
    '.obr-arrow:disabled{opacity:.35;cursor:default}',
    '.obr-beads{display:flex;flex-direction:column-reverse;gap:2px;height:90px;justify-content:flex-start;margin:4px 0}',
    '.obr-bead{width:26px;height:7px;border-radius:4px;background:#f39c12}',
    '.obr-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;max-width:640px;margin:10px auto}',
    '.obr-opt{font:inherit;font-size:1.6rem;font-weight:700;padding:14px;border-radius:14px;border:2px solid #4a7bd0;background:#fff;color:#234;cursor:pointer}',
    '.obr-opt.right{background:#2e9e5b;color:#fff;border-color:#2e9e5b}',
    '.obr-opt.wrong{background:#e74c3c;color:#fff;border-color:#e74c3c}',
    '.obr-opt:disabled{cursor:default}',
    '.obr-fb{text-align:center;font-size:1.2rem;min-height:1.6em;margin:10px 0;font-weight:600}',
    '.obr-fb.ok{color:#2e9e5b}.obr-fb.bad{color:#c0392b}',
    '.obr-center{text-align:center}',
    '@media (max-width:520px){.obr-col{width:56px}.obr-big{font-size:1.6rem}.obr-task{font-size:1.1rem}.obr-opt{font-size:1.3rem}}'
  ].join('\n');
  document.head.appendChild(style);

  /* ---------- Каркас интерфейса ---------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  var wrap = el('div', 'obr');
  var modeBar = el('div', 'obr-bar');
  var levelBar = el('div', 'obr-bar');
  var scoreEl = el('div', 'obr-score');
  var stage = el('div', 'obr-stage');
  var fbEl = el('div', 'obr-fb');
  fbEl.setAttribute('aria-live', 'polite');

  wrap.appendChild(modeBar);
  wrap.appendChild(levelBar);
  wrap.appendChild(scoreEl);
  wrap.appendChild(stage);
  wrap.appendChild(fbEl);

  // Убираем старые экземпляры игры (если скрипт подключён повторно)
  Array.prototype.slice.call(root.querySelectorAll('.obr')).forEach(function (old) {
    if (old.parentNode) old.parentNode.removeChild(old);
  });
  // Очищаем заглушку только в отдельном контейнере игры, чтобы не стереть
  // остальную страницу (body, main) и разметку, созданную createGame
  if (!game && root !== document.body && root.tagName !== 'MAIN') {
    root.innerHTML = '';
  }
  root.appendChild(wrap);

  /* ---------- Состояние ---------- */
  var state = {
    mode: 'a',
    level: 1,
    digits: [],
    counters: [],
    solved: 0,
    total: 0,
    locked: false,
    timer: null
  };

  var MODES = [
    { id: 'a', label: 'а) Набери число' },
    { id: 'b', label: 'б) Выбери число' }
  ];

  MODES.forEach(function (m) {
    var b = el('button', 'obr-btn', m.label);
    b.type = 'button';
    b.dataset.mode = m.id;
    b.addEventListener('click', function () {
      state.mode = m.id;
      refreshBars();
      newRound();
    });
    modeBar.appendChild(b);
  });

  Object.keys(LEVELS).forEach(function (lv) {
    var b = el('button', 'obr-btn', LEVELS[lv].name);
    b.type = 'button';
    b.dataset.level = lv;
    b.addEventListener('click', function () {
      state.level = parseInt(lv, 10);
      refreshBars();
      newRound();
    });
    levelBar.appendChild(b);
  });

  function refreshBars() {
    Array.prototype.forEach.call(modeBar.children, function (b) {
      b.classList.toggle('active', b.dataset.mode === state.mode);
    });
    Array.prototype.forEach.call(levelBar.children, function (b) {
      b.classList.toggle('active', parseInt(b.dataset.level, 10) === state.level);
    });
  }

  function updateScore() {
    scoreEl.textContent = 'Решено верно: ' + state.solved + ' из ' + state.total;
  }

  /* ---------- Обратная связь ---------- */
  function feedback(ok, msg) {
    // Сообщение выводим сами, в своей плашке под заданием:
    // общий Num.feedback(el, ok, text) ждёт первым аргументом элемент, а не флаг.
    fbEl.textContent = msg || '';
    fbEl.className = 'obr-fb ' + (ok ? 'ok' : 'bad');
  }

  function clearFeedback() {
    fbEl.textContent = '';
    fbEl.className = 'obr-fb';
  }

  function scheduleNext() {
    state.locked = true;
    if (state.timer) clearTimeout(state.timer);
    state.timer = setTimeout(function () {
      state.timer = null;
      newRound();
    }, 1600);
  }

  /* ---------- Режим (а): счёты по разрядам ---------- */
  function renderA() {
    var d = state.digits;
    var len = d.length;
    state.counters = [];
    for (var i = 0; i < len; i++) state.counters.push(0);

    var task = el('div', 'obr-task');
    task.appendChild(document.createTextNode('Набери на счётах число '));
    task.appendChild(el('span', 'obr-big', fmt(digitsToNum(d))));
    stage.appendChild(task);

    var abacus = el('div', 'obr-abacus');
    var cols = [];

    // Разбиваем на классы: класс тысяч и класс единиц
    var thousandsCount = Math.max(0, len - 3);
    var groups = [];
    if (thousandsCount > 0) groups.push({ title: 'Класс тысяч', from: 0, to: thousandsCount });
    groups.push({ title: 'Класс единиц', from: thousandsCount, to: len });

    groups.forEach(function (g) {
      var cls = el('div', 'obr-class');
      cls.appendChild(el('div', 'obr-class-title', g.title));
      var row = el('div', 'obr-cols');
      for (var i = g.from; i < g.to; i++) {
        row.appendChild(makeColumn(i, len - 1 - i, cols));
      }
      cls.appendChild(row);
      abacus.appendChild(cls);
    });
    stage.appendChild(abacus);

    var center = el('div', 'obr-center');
    var check = el('button', 'obr-btn main', 'Проверить');
    check.type = 'button';
    check.addEventListener('click', function () {
      if (state.locked) return;
      var wrong = 0;
      for (var i = 0; i < len; i++) {
        var ok = state.counters[i] === d[i];
        cols[i].classList.toggle('wrong', !ok);
        cols[i].classList.toggle('right', ok);
        if (!ok) wrong++;
      }
      state.total++;
      if (wrong === 0) {
        state.solved++;
        updateScore();
        feedback(true, 'Верно! Число ' + fmt(digitsToNum(d)) + ' = ' + composition(d) + '.');
        scheduleNext();
      } else {
        updateScore();
        feedback(false, 'Есть ошибки в разрядах, отмеченных красным. Исправь их!');
      }
    });
    center.appendChild(check);
    stage.appendChild(center);
  }

  function makeColumn(index, rankIdx, cols) {
    var col = el('div', 'obr-col');
    col.appendChild(el('div', 'obr-rank', RANKS[rankIdx].full));

    var up = el('button', 'obr-arrow', '▲');
    up.type = 'button';
    up.setAttribute('aria-label', 'Добавить: ' + RANKS[rankIdx].full);
    var beads = el('div', 'obr-beads');
    var val = el('div', 'obr-val', '0');
    var down = el('button', 'obr-arrow', '▼');
    down.type = 'button';
    down.setAttribute('aria-label', 'Убрать: ' + RANKS[rankIdx].full);

    function draw() {
      var v = state.counters[index];
      val.textContent = String(v);
      beads.innerHTML = '';
      for (var k = 0; k < v; k++) beads.appendChild(el('div', 'obr-bead'));
      up.disabled = v >= 9;
      down.disabled = v <= 0;
      col.classList.remove('wrong', 'right');
    }

    up.addEventListener('click', function () {
      if (state.locked) return;
      if (state.counters[index] < 9) state.counters[index]++;
      draw();
    });
    down.addEventListener('click', function () {
      if (state.locked) return;
      if (state.counters[index] > 0) state.counters[index]--;
      draw();
    });

    col.appendChild(up);
    col.appendChild(beads);
    col.appendChild(val);
    col.appendChild(down);
    draw();
    cols[index] = col;
    return col;
  }

  /* ---------- Режим (б): выбор числа по разрядному составу ---------- */
  function renderB() {
    var d = state.digits;
    var correct = digitsToNum(d);
    var wrongs = distractors(d, 3);

    var task = el('div', 'obr-task');
    task.appendChild(document.createTextNode('Какое число состоит из: '));
    task.appendChild(el('br'));
    task.appendChild(el('span', 'obr-big', composition(d)));
    task.appendChild(document.createTextNode('?'));
    stage.appendChild(task);

    var opts = el('div', 'obr-opts');
    var options = shuffle([correct].concat(wrongs));
    var buttons = [];

    options.forEach(function (n) {
      var b = el('button', 'obr-opt', fmt(n));
      b.type = 'button';
      b.addEventListener('click', function () {
        if (state.locked) return;
        state.total++;
        if (n === correct) {
          state.solved++;
          b.classList.add('right');
          buttons.forEach(function (x) { x.disabled = true; });
          updateScore();
          feedback(true, 'Правильно! ' + composition(d) + ' — это ' + fmt(correct) + '.');
          scheduleNext();
        } else {
          b.classList.add('wrong');
          b.disabled = true;
          updateScore();
          feedback(false, 'Неверно. Проверь каждый разряд — не забудь про нули!');
        }
      });
      buttons.push(b);
      opts.appendChild(b);
    });
    stage.appendChild(opts);
  }

  /* ---------- Раунд ---------- */
  function newRound() {
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    state.locked = false;
    clearFeedback();
    stage.innerHTML = '';

    // Для режима (б) нужны минимум 3 варианта-ловушки
    var d, tries = 0;
    do {
      d = genDigits(state.level);
      tries++;
    } while (state.mode === 'b' && distractors(d, 3).length < 3 && tries < 50);
    state.digits = d;

    if (game && typeof game.nextRound === 'function') {
      try { game.nextRound(); } catch (e) {}
    }

    if (state.mode === 'a') renderA();
    else renderB();
    updateScore();
  }

  /* ---------- Старт ---------- */
  refreshBars();
  newRound();
})();
