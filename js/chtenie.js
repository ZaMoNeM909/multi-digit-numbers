/* =========================================================
   Игра «Чтение многозначных чисел»
   10 раундов. Показываем число крупно, даём 4 варианта
   прочтения: один правильный и 3 ловушки (похожие числа:
   переставлены цифры, сдвинут класс ×10 / ÷10, потерян ноль).
   ========================================================= */
(function () {
  'use strict';

  var ROUNDS = 10;

  /* ---------- Запасные реализации, если Num не подключён ---------- */
  var Fallback = (function () {
    var UNITS_M = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
    var UNITS_F = ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
    var TEENS = ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать',
      'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
    var TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят',
      'семьдесят', 'восемьдесят', 'девяносто'];
    var HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот',
      'семьсот', 'восемьсот', 'девятьсот'];

    function plural(n, forms) {
      var n100 = n % 100, n10 = n % 10;
      if (n100 >= 11 && n100 <= 14) return forms[2];
      if (n10 === 1) return forms[0];
      if (n10 >= 2 && n10 <= 4) return forms[1];
      return forms[2];
    }

    // Три цифры (0..999) словами
    function triad(n, female) {
      var words = [];
      var h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10;
      if (h) words.push(HUNDREDS[h]);
      if (t === 1) {
        words.push(TEENS[u]);
      } else {
        if (t) words.push(TENS[t]);
        if (u) words.push((female ? UNITS_F : UNITS_M)[u]);
      }
      return words.join(' ');
    }

    function toWords(n) {
      n = Math.floor(Math.abs(Number(n) || 0));
      if (n === 0) return 'ноль';
      var parts = [];
      var mlrd = Math.floor(n / 1e9);
      var mln = Math.floor((n % 1e9) / 1e6);
      var ths = Math.floor((n % 1e6) / 1e3);
      var rest = n % 1e3;
      if (mlrd) parts.push(triad(mlrd, false) + ' ' + plural(mlrd, ['миллиард', 'миллиарда', 'миллиардов']));
      if (mln) parts.push(triad(mln, false) + ' ' + plural(mln, ['миллион', 'миллиона', 'миллионов']));
      if (ths) parts.push(triad(ths, true) + ' ' + plural(ths, ['тысяча', 'тысячи', 'тысяч']));
      if (rest) parts.push(triad(rest, false));
      return parts.join(' ');
    }

    function format(n) {
      // Разбиваем на классы неразрывным пробелом
      return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    }

    return { toWords: toWords, format: format };
  })();

  function fmt(n) {
    if (window.Num && typeof window.Num.format === 'function') return window.Num.format(n);
    return Fallback.format(n);
  }

  function words(n) {
    if (window.Num && typeof window.Num.toWords === 'function') return window.Num.toWords(n);
    return Fallback.toWords(n);
  }

  /* ---------- Вспомогательные функции ---------- */
  var rnd = window.Num.rand;
  var shuffle = window.Num.shuffle;

  // Загаданное число: 4–7 знаков, часто с нулями внутри (чтобы была ловушка «потерян ноль»)
  function makeNumber() {
    var len = [4, 5, 5, 6, 6, 6, 7][rnd(0, 6)];
    var digits = [rnd(1, 9)];
    for (var i = 1; i < len; i++) {
      digits.push(Math.random() < 0.3 ? 0 : rnd(0, 9));
    }
    // Гарантируем хотя бы один ноль в половине случаев
    if (digits.indexOf(0) === -1 && Math.random() < 0.5) {
      digits[rnd(1, len - 1)] = 0;
    }
    return parseInt(digits.join(''), 10);
  }

  /* ---------- Генераторы ловушек ---------- */

  // Переставить две соседние различающиеся цифры
  function trapSwap(n) {
    var s = String(n).split('');
    var idx = [];
    for (var i = 0; i < s.length - 1; i++) {
      if (s[i] !== s[i + 1] && !(i === 0 && s[i + 1] === '0')) idx.push(i);
    }
    if (!idx.length) return null;
    var k = idx[rnd(0, idx.length - 1)];
    var t = s[k]; s[k] = s[k + 1]; s[k + 1] = t;
    return parseInt(s.join(''), 10);
  }

  // Сдвинуть класс: ×10
  function trapTimes10(n) {
    var m = n * 10;
    return m < 1e9 ? m : null;
  }

  // Сдвинуть класс: ÷10 (только если число делится на 10, иначе — отбрасываем последнюю цифру)
  function trapDiv10(n) {
    var m = Math.floor(n / 10);
    return m >= 100 ? m : null;
  }

  // Потерян ноль: убрать один ноль из записи (или вставить лишний, если нулей нет)
  function trapLoseZero(n) {
    var s = String(n);
    var zeros = [];
    for (var i = 1; i < s.length; i++) if (s[i] === '0') zeros.push(i);
    if (zeros.length) {
      var k = zeros[rnd(0, zeros.length - 1)];
      return parseInt(s.slice(0, k) + s.slice(k + 1), 10);
    }
    // Нулей нет — ошибка наоборот: лишний ноль внутри
    var pos = rnd(1, s.length - 1);
    return parseInt(s.slice(0, pos) + '0' + s.slice(pos), 10);
  }

  // Запасная ловушка: изменить одну цифру
  function trapDigit(n) {
    var s = String(n).split('');
    var k = rnd(0, s.length - 1);
    var d = parseInt(s[k], 10);
    var nd = (d + rnd(1, 8)) % 10;
    if (k === 0 && nd === 0) nd = 1 + (d % 9);
    s[k] = String(nd);
    return parseInt(s.join(''), 10);
  }

  // Собрать 4 уникальных варианта: правильный + 3 ловушки
  function makeOptions(n) {
    var correctText = words(n);
    var used = {};
    used[correctText] = true;
    var traps = [];

    function tryAdd(m) {
      if (m === null || m === undefined || isNaN(m) || m <= 0 || m === n) return false;
      var w = words(m);
      if (used[w]) return false;
      used[w] = true;
      traps.push({ value: m, text: w, correct: false });
      return true;
    }

    // По одной ловушке каждого типа, ×10 или ÷10 выбираем случайно
    var shiftFirst = Math.random() < 0.5 ? trapTimes10 : trapDiv10;
    var shiftSecond = shiftFirst === trapTimes10 ? trapDiv10 : trapTimes10;
    var generators = shuffle([
      trapSwap,
      function (x) { return shiftFirst(x); },
      trapLoseZero
    ]);

    generators.forEach(function (g) {
      if (traps.length < 3) tryAdd(g(n));
    });

    // Если чего-то не хватило — добираем
    var extra = [shiftSecond, trapSwap, trapLoseZero, trapDigit];
    var guard = 0;
    while (traps.length < 3 && guard < 100) {
      tryAdd(extra[guard % extra.length](n));
      guard++;
    }
    while (traps.length < 3) {
      tryAdd(trapDigit(n));
    }

    var all = traps.slice(0, 3);
    all.push({ value: n, text: correctText, correct: true });
    return shuffle(all);
  }

  /* ---------- Стили (на случай, если в CSS их нет) ---------- */
  function injectStyles() {
    if (document.getElementById('chtenie-styles')) return;
    var css = [
      '.ch-wrap{max-width:760px;margin:0 auto;padding:16px;font-family:inherit;}',
      '.ch-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px;font-weight:600;}',
      '.ch-bar{height:10px;background:#e6e9f2;border-radius:6px;overflow:hidden;margin-bottom:18px;}',
      '.ch-bar-fill{height:100%;background:#4f7cff;width:0;transition:width .3s;}',
      '.ch-task{text-align:center;margin-bottom:8px;font-size:1.1rem;}',
      '.ch-number{text-align:center;font-size:clamp(2.4rem,9vw,4.5rem);font-weight:800;letter-spacing:.04em;margin:8px 0 22px;padding:16px;background:#fff8e1;border-radius:16px;box-shadow:0 2px 8px rgba(0,0,0,.08);color:#222;}',
      '.ch-options{display:grid;grid-template-columns:1fr;gap:12px;}',
      '.ch-opt{display:block;width:100%;text-align:left;font-size:1.1rem;line-height:1.4;padding:14px 16px;border:2px solid #c9d3ee;border-radius:12px;background:#fff;color:#222;cursor:pointer;transition:transform .1s,border-color .2s,background .2s;font-family:inherit;}',
      '.ch-opt:hover:not(:disabled){border-color:#4f7cff;transform:translateY(-1px);}',
      '.ch-opt:disabled{cursor:default;}',
      '.ch-opt .ch-key{display:inline-block;min-width:1.6em;font-weight:700;color:#4f7cff;}',
      '.ch-opt.ch-correct{background:#d8f5d8;border-color:#2e9e3e;color:#145a1f;}',
      '.ch-opt.ch-wrong{background:#fbdada;border-color:#d33;color:#7a1414;}',
      '.ch-feedback{min-height:1.6em;text-align:center;font-size:1.15rem;font-weight:700;margin:16px 0 8px;}',
      '.ch-feedback.ok{color:#2e9e3e;}',
      '.ch-feedback.bad{color:#d33;}',
      '.ch-actions{text-align:center;margin-top:8px;}',
      '.ch-btn{font-size:1.1rem;padding:12px 28px;border:none;border-radius:12px;background:#4f7cff;color:#fff;cursor:pointer;font-weight:700;font-family:inherit;}',
      '.ch-btn:hover{filter:brightness(1.08);}',
      '.ch-btn[hidden]{display:none;}',
      '.ch-result{text-align:center;padding:24px 12px;}',
      '.ch-result h2{margin:0 0 12px;}',
      '.ch-result .ch-big{font-size:3rem;font-weight:800;margin:12px 0;}',
      '.ch-result a{display:inline-block;margin:8px;}',
      '@media (min-width:640px){.ch-options{grid-template-columns:1fr 1fr;}}',
      '@media (prefers-color-scheme:dark){.ch-number{background:#3a3320;color:#fff;}.ch-opt{background:#1f2330;color:#eee;border-color:#3b4560;}.ch-bar{background:#2a2f3d;}}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'chtenie-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- Состояние игры ---------- */
  var state = {
    round: 0,
    score: 0,
    answered: false,
    number: 0,
    options: [],
    usedNumbers: {}
  };

  var root, el = {};

  function findRoot() {
    return document.getElementById('game') ||
      document.getElementById('chtenie') ||
      document.querySelector('[data-game]') ||
      document.querySelector('main') ||
      document.body;
  }

  function buildUI() {
    root.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'ch-wrap';
    wrap.innerHTML =
      '<div class="ch-top">' +
      '  <span class="ch-round"></span>' +
      '  <span class="ch-score"></span>' +
      '</div>' +
      '<div class="ch-bar"><div class="ch-bar-fill"></div></div>' +
      '<div class="ch-task">Как правильно прочитать число?</div>' +
      '<div class="ch-number" aria-live="polite"></div>' +
      '<div class="ch-options" role="group" aria-label="Варианты ответа"></div>' +
      '<div class="ch-feedback" aria-live="polite"></div>' +
      '<div class="ch-actions"><button type="button" class="ch-btn ch-next" hidden>Дальше</button></div>';
    root.appendChild(wrap);

    el.wrap = wrap;
    el.round = wrap.querySelector('.ch-round');
    el.score = wrap.querySelector('.ch-score');
    el.bar = wrap.querySelector('.ch-bar-fill');
    el.number = wrap.querySelector('.ch-number');
    el.options = wrap.querySelector('.ch-options');
    el.feedback = wrap.querySelector('.ch-feedback');
    el.next = wrap.querySelector('.ch-next');

    el.next.addEventListener('click', nextRound);
  }

  function updateHeader() {
    el.round.textContent = 'Раунд ' + (state.round + 1) + ' из ' + ROUNDS;
    el.score.textContent = 'Верно: ' + state.score;
    el.bar.style.width = (state.round / ROUNDS * 100) + '%';
  }

  function newNumber() {
    var n, guard = 0;
    do {
      n = makeNumber();
      guard++;
    } while (state.usedNumbers[n] && guard < 50);
    state.usedNumbers[n] = true;
    return n;
  }

  function renderRound() {
    state.answered = false;
    state.number = newNumber();
    state.options = makeOptions(state.number);

    updateHeader();
    el.number.textContent = fmt(state.number);
    el.feedback.textContent = '';
    el.feedback.className = 'ch-feedback';
    el.next.hidden = true;
    el.options.innerHTML = '';

    state.options.forEach(function (opt, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ch-opt';
      b.innerHTML = '<span class="ch-key">' + (i + 1) + '.</span> ';
      b.appendChild(document.createTextNode(opt.text));
      b.addEventListener('click', function () { choose(i); });
      el.options.appendChild(b);
    });
  }

  function choose(i) {
    if (state.answered) return;
    state.answered = true;

    var buttons = el.options.querySelectorAll('.ch-opt');
    var chosen = state.options[i];

    state.options.forEach(function (opt, k) {
      buttons[k].disabled = true;
      if (opt.correct) buttons[k].classList.add('ch-correct');
    });

    if (chosen.correct) {
      state.score++;
      el.feedback.textContent = 'Правильно! Молодец!';
      el.feedback.className = 'ch-feedback ok';
    } else {
      buttons[i].classList.add('ch-wrong');
      el.feedback.textContent = 'Неверно. Этот вариант — запись числа ' + fmt(chosen.value) + '.';
      el.feedback.className = 'ch-feedback bad';
    }

    el.score.textContent = 'Верно: ' + state.score;
    el.bar.style.width = ((state.round + 1) / ROUNDS * 100) + '%';
    el.next.textContent = state.round + 1 >= ROUNDS ? 'Результат' : 'Дальше';
    el.next.hidden = false;
    el.next.focus();
  }

  function nextRound() {
    if (!state.answered) return;
    state.round++;
    if (state.round >= ROUNDS) {
      showResult();
    } else {
      renderRound();
    }
  }

  function resultText(score) {
    if (score === ROUNDS) return 'Превосходно! Ты отлично читаешь многозначные числа!';
    if (score >= 8) return 'Очень хорошо! Почти без ошибок.';
    if (score >= 5) return 'Неплохо! Потренируйся ещё немного.';
    return 'Нужно потренироваться. Читай число по классам: сначала тысячи, потом единицы.';
  }

  function showResult() {
    el.wrap.innerHTML =
      '<div class="ch-result">' +
      '  <h2>Игра окончена!</h2>' +
      '  <div class="ch-big">' + state.score + ' / ' + ROUNDS + '</div>' +
      '  <p>' + resultText(state.score) + '</p>' +
      '  <button type="button" class="ch-btn ch-restart">Играть ещё раз</button>' +
      '  <div><a href="index.html">← На главную</a></div>' +
      '</div>';
    el.wrap.querySelector('.ch-restart').addEventListener('click', start);
  }

  function start() {
    state.round = 0;
    state.score = 0;
    state.answered = false;
    state.usedNumbers = {};
    buildUI();
    renderRound();
  }

  /* ---------- Клавиатура: 1–4 — выбор, Enter — дальше ---------- */
  function onKey(e) {
    if (!el.options || !document.body.contains(el.options)) return;
    if (!state.answered && e.key >= '1' && e.key <= '4') {
      var idx = parseInt(e.key, 10) - 1;
      if (idx < state.options.length) {
        e.preventDefault();
        choose(idx);
      }
    } else if (state.answered && e.key === 'Enter' && el.next && !el.next.hidden &&
      document.activeElement !== el.next) {
      e.preventDefault();
      nextRound();
    }
  }

  function init() {
    root = findRoot();
    injectStyles();
    document.addEventListener('keydown', onKey);
    start();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
