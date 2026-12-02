/*
 * js/common.js
 * Общие функции для игр по теме «Нумерация. Многозначные числа».
 * Подключается обычным тегом <script src="js/common.js"></script>,
 * создаёт глобальный объект Num. Модули не используются.
 */
(function (global) {
  'use strict';

  // ---------- Случайные числа и перемешивание ----------

  // Случайное целое число от min до max включительно
  function rand(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    if (max < min) { var t = min; min = max; max = t; }
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  // Перемешивание массива (Фишер–Йетс), возвращает новый массив
  function shuffle(arr) {
    var a = Array.prototype.slice.call(arr || []);
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  // ---------- Форматирование по классам ----------

  var NBSP = ' ';

  // 1234567 -> "1 234 567" (с неразрывными пробелами)
  function format(n) {
    var num = Math.floor(Math.abs(Number(n)));
    if (!isFinite(num)) return String(n);
    var sign = Number(n) < 0 ? '-' : '';
    var s = String(num);
    var parts = [];
    while (s.length > 3) {
      parts.unshift(s.slice(-3));
      s = s.slice(0, -3);
    }
    parts.unshift(s);
    return sign + parts.join(NBSP);
  }

  // ---------- Чтение чисел словами ----------

  var UNITS_M = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  var UNITS_F = ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  var TEENS = ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать',
    'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
  var TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят',
    'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
  var HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот',
    'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];

  // Выбор формы слова: 1 тысяча, 2 тысячи, 5 тысяч
  function plural(n, one, few, many) {
    var n100 = n % 100;
    var n10 = n % 10;
    if (n100 >= 11 && n100 <= 19) return many;
    if (n10 === 1) return one;
    if (n10 >= 2 && n10 <= 4) return few;
    return many;
  }

  // Слова для трёхзначной группы (класса) 1..999; fem — женский род
  function triadWords(n, fem) {
    var words = [];
    var h = Math.floor(n / 100);
    var rest = n % 100;
    var t = Math.floor(rest / 10);
    var u = rest % 10;
    if (h) words.push(HUNDREDS[h]);
    if (t === 1) {
      words.push(TEENS[u]);
    } else {
      if (t) words.push(TENS[t]);
      if (u) words.push(fem ? UNITS_F[u] : UNITS_M[u]);
    }
    return words;
  }

  // Число от 0 до 999 999 999 словами
  function toWords(n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n < 0 || n > 999999999) return '';
    if (n === 0) return 'ноль';

    var millions = Math.floor(n / 1000000);
    var thousands = Math.floor((n % 1000000) / 1000);
    var units = n % 1000;
    var words = [];

    if (millions) {
      words = words.concat(triadWords(millions, false));
      words.push(plural(millions, 'миллион', 'миллиона', 'миллионов'));
    }
    if (thousands) {
      words = words.concat(triadWords(thousands, true));
      words.push(plural(thousands, 'тысяча', 'тысячи', 'тысяч'));
    }
    if (units) {
      words = words.concat(triadWords(units, false));
    }
    return words.join(' ');
  }

  // ---------- Диапазон чисел (единый, без выбора класса) ----------

  // Один общий диапазон: многозначные числа до 999 999
  var LEVEL_KEY = 'all';
  var LEVELS = {
    all: { name: 'Многозначные числа', min: 1000, max: 999999 }
  };

  // Любое значение уровня (в том числе старые '3', '4', 'easy', 'hard')
  // приводится к единственному уровню
  function normalizeLevel(value) {
    return LEVEL_KEY;
  }

  // Совместимость со старым API: всегда возвращает единый уровень
  function getLevel() {
    return LEVEL_KEY;
  }

  // Совместимость со старым API: аргумент игнорируется
  function setLevel(level) {
    return LEVEL_KEY;
  }

  // Возвращает единый диапазон; аргумент уровня игнорируется
  function getRange(level) {
    var l = LEVELS[LEVEL_KEY];
    return { min: l.min, max: l.max, name: l.name };
  }

  // Случайное число из единого диапазона; аргумент уровня игнорируется
  function randomByLevel(level) {
    var r = getRange();
    return rand(r.min, r.max);
  }

  // ---------- Стили анимаций (на случай, если в CSS их нет) ----------

  var stylesInjected = false;
  function injectStyles() {
    if (stylesInjected || typeof document === 'undefined') return;
    stylesInjected = true;
    if (document.getElementById('num-common-styles')) return;
    var css = [
      '@keyframes numPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.1);opacity:1}100%{transform:scale(1)}}',
      '@keyframes numShake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}',
      '.num-feedback{display:block;margin:12px 0;padding:10px 14px;border-radius:12px;font-weight:bold;text-align:center}',
      '.num-feedback.ok{background:#e3f9e5;color:#1b7a2c;animation:numPop .45s ease}',
      '.num-feedback.bad{background:#fde8e8;color:#b3261e;animation:numShake .45s ease}',
      '.num-game-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;font-weight:bold}',
      '.num-progress{height:12px;background:#e6e9f2;border-radius:8px;overflow:hidden;margin-bottom:16px}',
      '.num-progress-bar{height:100%;width:0;background:linear-gradient(90deg,#4caf50,#8bc34a);transition:width .4s ease}',
      '.num-result{text-align:center;padding:20px;animation:numPop .5s ease}',
      '.num-stars{font-size:48px;letter-spacing:6px;color:#ffb300;margin:12px 0}',
      '.num-stars .off{color:#ccc}',
      '.num-again{font-size:18px;padding:10px 22px;border:none;border-radius:12px;background:#3f7ee8;color:#fff;cursor:pointer}',
      '.num-again:hover{filter:brightness(1.1)}'
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'num-common-styles';
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  // ---------- Обратная связь ----------

  // Показывает «Верно!» или «Подумай ещё» (+ правильный ответ) с анимацией
  function feedback(el, ok, text) {
    if (!el) return;
    injectStyles();
    var msg = ok ? 'Верно!' : 'Подумай ещё.';
    if (!ok && text !== undefined && text !== null && text !== '') {
      msg += ' Правильный ответ: ' + text;
    } else if (ok && text) {
      msg += ' ' + text;
    }
    el.classList.remove('ok', 'bad');
    el.classList.add('num-feedback', 'feedback');
    // Перезапуск анимации
    void el.offsetWidth;
    el.classList.add(ok ? 'ok' : 'bad');
    el.textContent = msg;
    el.setAttribute('role', 'status');
  }

  // ---------- Игровой каркас ----------

  function starsFor(score, total) {
    var p = total ? score / total : 0;
    if (p >= 0.9) return 3;
    if (p >= 0.7) return 2;
    if (p >= 0.4) return 1;
    return 0;
  }

  /*
   * createGame({rounds, onRound, root})
   * onRound(ctx) вызывается на каждом раунде. ctx:
   *   round  — номер раунда (с 1), total — всего раундов,
   *   area   — элемент, куда игра рисует задание,
   *   level  — текущий уровень, range — {min,max},
   *   done(ok, delay) — сообщить результат раунда и перейти к следующему.
   */
  function createGame(opts) {
    opts = opts || {};
    var total = opts.rounds || 10;
    var onRound = opts.onRound || function () {};
    var root = typeof opts.root === 'string' ? document.querySelector(opts.root) : opts.root;
    if (!root) throw new Error('Num.createGame: не найден root');
    injectStyles();

    var round = 0;
    var score = 0;
    var finished = false;
    var locked = false;
    var timer = null;

    root.innerHTML = '';
    var head = document.createElement('div');
    head.className = 'num-game-head';
    var roundEl = document.createElement('span');
    roundEl.className = 'num-round';
    var scoreEl = document.createElement('span');
    scoreEl.className = 'num-score';
    head.appendChild(roundEl);
    head.appendChild(scoreEl);

    var progress = document.createElement('div');
    progress.className = 'num-progress';
    var bar = document.createElement('div');
    bar.className = 'num-progress-bar';
    progress.appendChild(bar);

    var area = document.createElement('div');
    area.className = 'num-area';

    root.appendChild(head);
    root.appendChild(progress);
    root.appendChild(area);

    function updateHead() {
      roundEl.textContent = 'Задание ' + Math.min(round, total) + ' из ' + total;
      scoreEl.textContent = 'Очки: ' + score;
      bar.style.width = Math.round(((round - 1) / total) * 100) + '%';
    }

    function nextRound() {
      if (round >= total) { showResult(); return; }
      round++;
      locked = false;
      area.innerHTML = '';
      updateHead();
      onRound({
        round: round,
        total: total,
        area: area,
        level: getLevel(),
        range: getRange(),
        done: done
      });
    }

    function done(ok, delay) {
      if (locked || finished) return;
      locked = true;
      if (ok) score++;
      scoreEl.textContent = 'Очки: ' + score;
      bar.style.width = Math.round((round / total) * 100) + '%';
      clearTimeout(timer);
      timer = setTimeout(nextRound, typeof delay === 'number' ? delay : (ok ? 1200 : 2200));
    }

    function showResult() {
      finished = true;
      bar.style.width = '100%';
      roundEl.textContent = 'Игра окончена';
      var stars = starsFor(score, total);
      area.innerHTML = '';
      var box = document.createElement('div');
      box.className = 'num-result';

      var title = document.createElement('h2');
      title.textContent = stars === 3 ? 'Отлично!' : stars === 2 ? 'Хорошо!' : stars === 1 ? 'Неплохо!' : 'Попробуй ещё раз!';
      var starsEl = document.createElement('div');
      starsEl.className = 'num-stars';
      starsEl.setAttribute('aria-label', 'Оценка: ' + stars + ' из 3');
      for (var i = 0; i < 3; i++) {
        var s = document.createElement('span');
        s.textContent = '★';
        if (i >= stars) s.className = 'off';
        starsEl.appendChild(s);
      }
      var text = document.createElement('p');
      text.textContent = 'Правильных ответов: ' + score + ' из ' + total;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-again btn';
      btn.textContent = 'Играть снова';
      btn.addEventListener('click', restart);

      box.appendChild(title);
      box.appendChild(starsEl);
      box.appendChild(text);
      box.appendChild(btn);
      area.appendChild(box);
      if (typeof opts.onFinish === 'function') opts.onFinish(score, total, stars);
    }

    function restart() {
      clearTimeout(timer);
      round = 0;
      score = 0;
      finished = false;
      locked = false;
      nextRound();
    }

    restart();

    return {
      restart: restart,
      done: done,
      getScore: function () { return score; },
      getRound: function () { return round; }
    };
  }

  // ---------- Экспорт ----------

  var Num = {
    rand: rand,
    shuffle: shuffle,
    format: format,
    toWords: toWords,
    plural: plural,
    getLevel: getLevel,
    setLevel: setLevel,
    getRange: getRange,
    randomByLevel: randomByLevel,
    normalizeLevel: normalizeLevel,
    LEVELS: LEVELS,
    feedback: feedback,
    createGame: createGame,
    starsFor: starsFor
  };

  global.Num = Num;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Num;
  }

  // ---------- Самопроверка (только под node) ----------

  function selfTest() {
    var cases = [
      [0, 'ноль'],
      [21, 'двадцать один'],
      [1000, 'одна тысяча'],
      [1001, 'одна тысяча один'],
      [2002, 'две тысячи два'],
      [5000, 'пять тысяч'],
      [11000, 'одиннадцать тысяч'],
      [21000, 'двадцать одна тысяча'],
      [100005, 'сто тысяч пять'],
      [342017, 'триста сорок две тысячи семнадцать'],
      [999999, 'девятьсот девяносто девять тысяч девятьсот девяносто девять']
    ];
    var failed = 0;
    for (var i = 0; i < cases.length; i++) {
      var got = toWords(cases[i][0]);
      if (got !== cases[i][1]) {
        failed++;
        console.error('ОШИБКА toWords(' + cases[i][0] + '): "' + got + '", ожидалось "' + cases[i][1] + '"');
      }
    }
    if (format(999999999) !== '999' + NBSP + '999' + NBSP + '999') {
      failed++;
      console.error('ОШИБКА format(999999999): "' + format(999999999) + '"');
    }
    // Единый диапазон: аргумент уровня не влияет на результат
    var r3 = getRange('3');
    var r4 = getRange('hard');
    if (r3.max !== 999999 || r4.max !== 999999 || r3.min !== r4.min) {
      failed++;
      console.error('ОШИБКА getRange: диапазон должен быть единым и до 999 999');
    }
    for (var k = 0; k < 50; k++) {
      var x = randomByLevel('easy');
      if (x < r3.min || x > r3.max || toWords(x) === '') {
        failed++;
        console.error('ОШИБКА randomByLevel: ' + x);
        break;
      }
    }
    if (failed) {
      process.exit(1);
    } else {
      console.log('Самопроверка Num пройдена: ' + cases.length + ' случаев.');
    }
  }

  if (typeof module !== 'undefined' && typeof process !== 'undefined' &&
      process.versions && process.versions.node) {
    selfTest();
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
