/* ===================================================================
   Игра «Сравнение многозначных чисел»
   Тема: Нумерация. Многозначные числа. 3–4 класс.
   10 раундов, кнопки «>», «<», «=», поддержка клавиатуры,
   подробное объяснение при ошибке.
   Зависит от js/common.js (объект Num) — подключать раньше этого файла.
   =================================================================== */
(function () {
  'use strict';

  /* ---------- Настройки ---------- */
  var TOTAL_ROUNDS = 10;
  var NBSP = ' ';

  /* ---------- Названия разрядов ---------- */
  // Именительный падеж (для перечисления: «сотни совпадают»)
  var PLACE_NOM = ['единицы', 'десятки', 'сотни', 'единицы тысяч', 'десятки тысяч', 'сотни тысяч'];
  // Родительный падеж (для «в разряде сотен»)
  var PLACE_GEN = ['единиц', 'десятков', 'сотен', 'единиц тысяч', 'десятков тысяч', 'сотен тысяч'];

  /* ---------- Вспомогательные функции ---------- */
  // Общие функции из common.js: случайное целое с включительными границами
  // и перемешивание копии массива
  var rand = Num.rand;
  var shuffle = Num.shuffle;

  // Запись числа с разделением на классы неразрывным пробелом (U+00A0): 345 678.
  // Своя реализация оставлена: разделитель в игре должен быть именно NBSP.
  function fmt(n) {
    var s = String(n);
    var out = '';
    while (s.length > 3) {
      out = NBSP + s.slice(-3) + out;
      s = s.slice(0, -3);
    }
    return s + out;
  }

  function digitAt(n, place) {
    return Math.floor(n / Math.pow(10, place)) % 10;
  }

  function lengthOf(n) {
    return String(n).length;
  }

  // Случайное число из заданного количества цифр
  function randomOfLength(len) {
    return rand(Math.pow(10, len - 1), Math.pow(10, len) - 1);
  }

  /* ---------- Число словами (до 999 999) ---------- */
  // Своя реализация: женский род у тысяч («одна/две тысячи»)
  // и формы «тысяча/тысячи/тысяч».
  var UNITS_M = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  var UNITS_F = ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  var TEENS = ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать',
    'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
  var TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят',
    'восемьдесят', 'девяносто'];
  var HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот',
    'восемьсот', 'девятьсот'];

  function triadToWords(n, feminine) {
    var words = [];
    var h = Math.floor(n / 100);
    var t = Math.floor((n % 100) / 10);
    var u = n % 10;
    if (h) words.push(HUNDREDS[h]);
    if (t === 1) {
      words.push(TEENS[u]);
    } else {
      if (t) words.push(TENS[t]);
      if (u) words.push(feminine ? UNITS_F[u] : UNITS_M[u]);
    }
    return words.join(' ');
  }

  function thousandWord(n) {
    var last2 = n % 100;
    var last = n % 10;
    if (last2 >= 11 && last2 <= 19) return 'тысяч';
    if (last === 1) return 'тысяча';
    if (last >= 2 && last <= 4) return 'тысячи';
    return 'тысяч';
  }

  function numberToWords(n) {
    if (n === 0) return 'ноль';
    var th = Math.floor(n / 1000);
    var rest = n % 1000;
    var parts = [];
    if (th) {
      parts.push(triadToWords(th, true));
      parts.push(thousandWord(th));
    }
    if (rest) parts.push(triadToWords(rest, false));
    return parts.join(' ');
  }

  /* ---------- Разрядные слагаемые ---------- */
  function toPlaceSum(n) {
    var len = lengthOf(n);
    var terms = [];
    for (var p = len - 1; p >= 0; p--) {
      var d = digitAt(n, p);
      if (d) terms.push(fmt(d * Math.pow(10, p)));
    }
    return terms.join(' + ');
  }

  /* ---------- Представление числа на экране ---------- */
  // kind: 'num' | 'words' | 'sum'
  function makeSide(value, kind) {
    var text;
    if (kind === 'words') text = numberToWords(value);
    else if (kind === 'sum') text = toPlaceSum(value);
    else text = fmt(value);
    return { value: value, kind: kind, text: text };
  }

  /* ---------- Генераторы пар ---------- */

  // 1) Разное количество цифр. У короткого числа старшая цифра крупнее,
  //    чтобы «на глаз» казалось, что оно больше.
  function genDiffLength() {
    var longLen = rand(5, 6);
    var shortLen = longLen - 1;
    var longFirst = rand(1, 3);
    var longNum = longFirst * Math.pow(10, longLen - 1) + rand(0, Math.pow(10, longLen - 1) - 1);
    var shortFirst = rand(7, 9);
    var shortNum = shortFirst * Math.pow(10, shortLen - 1) + rand(0, Math.pow(10, shortLen - 1) - 1);
    return [longNum, shortNum];
  }

  // 2) Одинаковая длина, отличие ровно в одном разряде
  function genOneDigit() {
    var len = rand(4, 6);
    var a = randomOfLength(len);
    // Чаще меняем не самый старший разряд — так поучительнее
    var place = Math.random() < 0.2 ? len - 1 : rand(0, len - 2);
    var old = digitAt(a, place);
    var nd;
    do {
      nd = rand(place === len - 1 ? 1 : 0, 9);
    } while (nd === old);
    var b = a + (nd - old) * Math.pow(10, place);
    return [a, b];
  }

  // 3) Те же цифры, но в другом порядке
  function genPermutation() {
    var len = rand(4, 6);
    for (var attempt = 0; attempt < 100; attempt++) {
      var digits = [];
      digits.push(rand(1, 9));
      for (var i = 1; i < len; i++) digits.push(rand(0, 9));
      var a = parseInt(digits.join(''), 10);
      var perm = shuffle(digits);
      if (perm[0] === 0) continue;
      var b = parseInt(perm.join(''), 10);
      if (a !== b) return [a, b];
      // Если перестановка совпала — попробуем поменять две соседние цифры
      for (var k = 0; k < len - 1; k++) {
        if (digits[k] !== digits[k + 1] && !(k === 0 && digits[1] === 0)) {
          var sw = digits.slice();
          var t = sw[k]; sw[k] = sw[k + 1]; sw[k + 1] = t;
          return [a, parseInt(sw.join(''), 10)];
        }
      }
    }
    return [43521, 45321];
  }

  // 4) Равные числа (обязательно с нулями внутри — интереснее для записи)
  function genEqualValue() {
    var len = rand(4, 6);
    var digits = [rand(1, 9)];
    for (var i = 1; i < len; i++) {
      digits.push(Math.random() < 0.35 ? 0 : rand(1, 9));
    }
    return parseInt(digits.join(''), 10);
  }

  // Построение раунда по типу
  function buildRound(type) {
    var pair, left, right;
    switch (type) {
      case 'len':
        pair = genDiffLength();
        left = makeSide(pair[0], 'num');
        right = makeSide(pair[1], 'num');
        break;
      case 'one':
        pair = genOneDigit();
        left = makeSide(pair[0], 'num');
        right = makeSide(pair[1], 'num');
        break;
      case 'oneSum':
        pair = genOneDigit();
        left = makeSide(pair[0], 'num');
        right = makeSide(pair[1], 'sum');
        break;
      case 'perm':
        pair = genPermutation();
        left = makeSide(pair[0], 'num');
        right = makeSide(pair[1], 'num');
        break;
      case 'eqWords':
        var v1 = genEqualValue();
        left = makeSide(v1, 'num');
        right = makeSide(v1, 'words');
        break;
      case 'eqSum':
        var v2 = genEqualValue();
        left = makeSide(v2, 'num');
        right = makeSide(v2, 'sum');
        break;
      default: // 'eqNum'
        var v3 = genEqualValue();
        left = makeSide(v3, 'num');
        right = makeSide(v3, 'num');
    }
    // Случайно меняем стороны местами
    if (Math.random() < 0.5) {
      var tmp = left; left = right; right = tmp;
    }
    var answer = left.value > right.value ? '>' : (left.value < right.value ? '<' : '=');
    return { type: type, left: left, right: right, answer: answer };
  }

  function buildPlan() {
    var types = ['len', 'len', 'one', 'one', 'perm', 'perm', 'eqWords', 'eqSum', 'oneSum'];
    types.push(Math.random() < 0.5 ? 'eqNum' : 'one');
    var plan = shuffle(types);
    // Не допускаем, чтобы подряд шли два одинаковых типа (по возможности)
    for (var i = 1; i < plan.length; i++) {
      if (plan[i] === plan[i - 1]) {
        for (var j = i + 1; j < plan.length; j++) {
          if (plan[j] !== plan[i] && (j + 1 >= plan.length || plan[j + 1] !== plan[i] || true)) {
            var t = plan[i]; plan[i] = plan[j]; plan[j] = t;
            break;
          }
        }
      }
    }
    return plan.map(buildRound);
  }

  /* ---------- Объяснение ---------- */
  function explain(round) {
    var a = round.left.value;
    var b = round.right.value;
    var pre = [];

    [round.left, round.right].forEach(function (side) {
      if (side.kind === 'words') {
        pre.push('Запишем число цифрами: «' + side.text + '» = ' + fmt(side.value) + '.');
      } else if (side.kind === 'sum') {
        pre.push('Сложим разрядные слагаемые: ' + side.text + ' = ' + fmt(side.value) + '.');
      }
    });

    var A = fmt(a), B = fmt(b);
    var maxLen = Math.max(lengthOf(a), lengthOf(b));
    var steps = [];
    var verdict = '';

    for (var p = maxLen - 1; p >= 0; p--) {
      var da = digitAt(a, p);
      var db = digitAt(b, p);
      var hasA = lengthOf(a) > p;
      var hasB = lengthOf(b) > p;

      if (da === db) {
        steps.push(PLACE_NOM[p] + ' совпадают (' + da + ' и ' + db + ')');
        continue;
      }

      // Первый различающийся разряд
      if (!hasA || !hasB) {
        var bigger = hasA ? A : B;
        var smaller = hasA ? B : A;
        var bigDigit = hasA ? da : db;
        steps.push('в разряде ' + PLACE_GEN[p] + ' у числа ' + bigger + ' стоит цифра ' + bigDigit +
          ', а у числа ' + smaller + ' ' + PLACE_GEN[p] + ' нет совсем — в нём меньше цифр (' +
          lengthOf(hasA ? b : a) + ' против ' + lengthOf(hasA ? a : b) + ')');
      } else {
        steps.push('в разряде ' + PLACE_GEN[p] + ' ' + da + (da > db ? ' > ' : ' < ') + db);
      }
      verdict = 'Значит, ' + A + (a > b ? ' > ' : ' < ') + B + '.';
      break;
    }

    if (a === b) {
      verdict = 'Все разряды совпадают, значит, ' + A + ' = ' + B + '.';
    }

    var text = '';
    if (pre.length) text += pre.join(' ') + ' ';
    text += 'Сравниваем по разрядам, начиная со старшего: ' + steps.join('; ') + '. ' + verdict;
    return text;
  }

  // Короткая подсказка-пояснение при правильном ответе
  function praise(round) {
    var phrases = ['Верно!', 'Правильно!', 'Отлично!', 'Молодец!', 'Так держать!'];
    var p = phrases[rand(0, phrases.length - 1)];
    return p + ' ' + fmt(round.left.value) + ' ' + round.answer + ' ' + fmt(round.right.value);
  }

  /* ---------- Стили игры ---------- */
  function injectStyles() {
    if (document.getElementById('sr-styles')) return;
    var css = '' +
      '.sr-game{max-width:820px;margin:0 auto;padding:16px;font-family:inherit;color:inherit;box-sizing:border-box}' +
      '.sr-game *{box-sizing:border-box}' +
      '.sr-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px;font-size:1.1rem;font-weight:600}' +
      '.sr-progress{height:12px;border-radius:8px;background:rgba(0,0,0,.08);overflow:hidden;margin-bottom:18px}' +
      '.sr-progress-bar{height:100%;width:0;background:linear-gradient(90deg,#4caf50,#8bc34a);transition:width .4s}' +
      '.sr-task{font-size:1.15rem;text-align:center;margin-bottom:14px}' +
      '.sr-card{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;background:#fff;border-radius:20px;padding:24px 16px;box-shadow:0 6px 20px rgba(0,0,0,.08);min-height:140px}' +
      '.sr-side{flex:1 1 220px;text-align:center;font-size:2rem;font-weight:700;color:#2b2d42;word-break:break-word;line-height:1.25}' +
      '.sr-side.sr-words{font-size:1.25rem;font-weight:600;font-style:italic}' +
      '.sr-side.sr-sum{font-size:1.4rem}' +
      '.sr-slot{flex:0 0 auto;width:72px;height:72px;border-radius:16px;border:3px dashed #9aa0b5;display:flex;align-items:center;justify-content:center;font-size:2.4rem;font-weight:800;color:#9aa0b5;transition:all .2s}' +
      '.sr-slot.sr-ok{border-style:solid;border-color:#43a047;color:#43a047;background:#e8f5e9}' +
      '.sr-slot.sr-bad{border-style:solid;border-color:#e53935;color:#e53935;background:#ffebee}' +
      '.sr-buttons{display:flex;justify-content:center;gap:18px;margin:22px 0 8px;flex-wrap:wrap}' +
      '.sr-btn{width:104px;height:104px;border:none;border-radius:22px;font-size:3rem;font-weight:800;cursor:pointer;color:#fff;box-shadow:0 6px 0 rgba(0,0,0,.18);transition:transform .1s,box-shadow .1s,opacity .2s}' +
      '.sr-btn:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.18)}' +
      '.sr-btn:disabled{opacity:.45;cursor:default}' +
      '.sr-btn:focus-visible{outline:4px solid #ffb300;outline-offset:3px}' +
      '.sr-gt{background:#1e88e5}.sr-lt{background:#8e24aa}.sr-eq{background:#fb8c00}' +
      '.sr-btn.sr-right{background:#43a047}' +
      '.sr-keys{text-align:center;font-size:.9rem;opacity:.7;margin-bottom:12px}' +
      '.sr-feedback{min-height:56px;border-radius:14px;padding:12px 16px;font-size:1.1rem;line-height:1.45;margin-top:8px}' +
      '.sr-feedback:empty{padding:0}' +
      '.sr-feedback.sr-ok{background:#e8f5e9;color:#1b5e20;font-weight:600;text-align:center}' +
      '.sr-feedback.sr-bad{background:#fff3e0;color:#5d4037}' +
      '.sr-next-wrap{text-align:center;margin-top:14px}' +
      '.sr-next{padding:14px 34px;font-size:1.2rem;font-weight:700;border:none;border-radius:14px;background:#3949ab;color:#fff;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.18)}' +
      '.sr-next:focus-visible{outline:4px solid #ffb300;outline-offset:3px}' +
      '.sr-hidden{display:none!important}' +
      '.sr-result{text-align:center;background:#fff;border-radius:20px;padding:28px 18px;box-shadow:0 6px 20px rgba(0,0,0,.08)}' +
      '.sr-result h2{margin:0 0 10px;font-size:1.8rem}' +
      '.sr-stars{font-size:2.6rem;letter-spacing:6px;margin:10px 0}' +
      '.sr-result p{font-size:1.2rem;margin:8px 0}' +
      '.sr-shake{animation:srShake .35s}' +
      '@keyframes srShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}' +
      '@media (max-width:520px){.sr-side{font-size:1.5rem}.sr-side.sr-words{font-size:1.05rem}.sr-side.sr-sum{font-size:1.1rem}' +
      '.sr-btn{width:84px;height:84px;font-size:2.4rem}.sr-slot{width:58px;height:58px;font-size:2rem}}';
    var style = document.createElement('style');
    style.id = 'sr-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* ---------- Поиск/создание контейнера ---------- */
  function getContainer() {
    var el = document.getElementById('game') ||
      document.getElementById('sravnenie-game') ||
      document.querySelector('[data-game="sravnenie"]');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'game';
    var host = document.querySelector('main') || document.body;
    host.appendChild(el);
    return el;
  }

  /* ---------- Состояние игры ---------- */
  var state = {
    rounds: [],
    index: 0,
    score: 0,
    answered: false
  };

  var ui = {};

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function buildUI(root) {
    root.innerHTML = '';
    var game = el('div', 'sr-game');

    var top = el('div', 'sr-top');
    ui.counter = el('span', '');
    ui.score = el('span', '');
    top.appendChild(ui.counter);
    top.appendChild(ui.score);

    var progress = el('div', 'sr-progress');
    ui.bar = el('div', 'sr-progress-bar');
    progress.appendChild(ui.bar);

    ui.play = el('div', '');

    var task = el('div', 'sr-task', 'Сравни числа и выбери знак:');

    var card = el('div', 'sr-card');
    ui.left = el('div', 'sr-side');
    ui.slot = el('div', 'sr-slot', '?');
    ui.slot.setAttribute('aria-live', 'polite');
    ui.right = el('div', 'sr-side');
    card.appendChild(ui.left);
    card.appendChild(ui.slot);
    card.appendChild(ui.right);
    ui.card = card;

    var buttons = el('div', 'sr-buttons');
    ui.btns = {};
    [['>', 'sr-gt', 'больше'], ['<', 'sr-lt', 'меньше'], ['=', 'sr-eq', 'равно']].forEach(function (b) {
      var btn = el('button', 'sr-btn ' + b[1], b[0]);
      btn.type = 'button';
      btn.setAttribute('aria-label', b[2]);
      btn.title = b[2];
      btn.addEventListener('click', function () { answer(b[0]); });
      ui.btns[b[0]] = btn;
      buttons.appendChild(btn);
    });

    var keys = el('div', 'sr-keys', 'Клавиши: > или Ю — больше, < или Б — меньше, = — равно, Enter — дальше');

    ui.feedback = el('div', 'sr-feedback');
    ui.feedback.setAttribute('aria-live', 'polite');

    var nextWrap = el('div', 'sr-next-wrap');
    ui.next = el('button', 'sr-next sr-hidden', 'Дальше →');
    ui.next.type = 'button';
    ui.next.addEventListener('click', nextRound);
    nextWrap.appendChild(ui.next);

    ui.play.appendChild(task);
    ui.play.appendChild(card);
    ui.play.appendChild(buttons);
    ui.play.appendChild(keys);
    ui.play.appendChild(ui.feedback);
    ui.play.appendChild(nextWrap);

    ui.result = el('div', 'sr-result sr-hidden');

    game.appendChild(top);
    game.appendChild(progress);
    game.appendChild(ui.play);
    game.appendChild(ui.result);
    root.appendChild(game);
  }

  function updateTop() {
    var shown = Math.min(state.index + 1, TOTAL_ROUNDS);
    ui.counter.textContent = 'Раунд ' + shown + ' из ' + TOTAL_ROUNDS;
    ui.score.textContent = '⭐ Верно: ' + state.score;
    var done = state.index + (state.answered ? 1 : 0);
    ui.bar.style.width = (done / TOTAL_ROUNDS * 100) + '%';
  }

  function sideClass(side) {
    if (side.kind === 'words') return 'sr-side sr-words';
    if (side.kind === 'sum') return 'sr-side sr-sum';
    return 'sr-side';
  }

  function showRound() {
    var r = state.rounds[state.index];
    state.answered = false;
    ui.left.className = sideClass(r.left);
    ui.left.textContent = r.left.text;
    ui.right.className = sideClass(r.right);
    ui.right.textContent = r.right.text;
    ui.slot.className = 'sr-slot';
    ui.slot.textContent = '?';
    ui.feedback.className = 'sr-feedback';
    ui.feedback.textContent = '';
    ui.next.classList.add('sr-hidden');
    ui.next.textContent = state.index === TOTAL_ROUNDS - 1 ? 'Результат →' : 'Дальше →';
    Object.keys(ui.btns).forEach(function (k) {
      ui.btns[k].disabled = false;
      ui.btns[k].classList.remove('sr-right');
    });
    updateTop();
  }

  function answer(sign) {
    if (state.answered || state.index >= TOTAL_ROUNDS) return;
    var r = state.rounds[state.index];
    state.answered = true;

    Object.keys(ui.btns).forEach(function (k) { ui.btns[k].disabled = true; });

    if (sign === r.answer) {
      state.score++;
      ui.slot.textContent = sign;
      ui.slot.className = 'sr-slot sr-ok';
      ui.feedback.className = 'sr-feedback sr-ok';
      ui.feedback.textContent = praise(r);
    } else {
      ui.slot.textContent = r.answer;
      ui.slot.className = 'sr-slot sr-bad';
      ui.btns[r.answer].classList.add('sr-right');
      ui.btns[r.answer].disabled = false;
      ui.card.classList.remove('sr-shake');
      void ui.card.offsetWidth; // перезапуск анимации
      ui.card.classList.add('sr-shake');
      ui.feedback.className = 'sr-feedback sr-bad';
      ui.feedback.textContent = 'Ты выбрал «' + sign + '», а нужно «' + r.answer + '». ' + explain(r);
    }

    updateTop();
    ui.next.classList.remove('sr-hidden');
    ui.next.focus({ preventScroll: true });
  }

  function nextRound() {
    if (!state.answered) return;
    state.index++;
    if (state.index >= TOTAL_ROUNDS) {
      showResult();
    } else {
      showRound();
    }
  }

  function showResult() {
    ui.play.classList.add('sr-hidden');
    ui.result.classList.remove('sr-hidden');
    ui.bar.style.width = '100%';
    ui.counter.textContent = 'Игра окончена';
    ui.score.textContent = '⭐ Верно: ' + state.score;

    var s = state.score;
    var stars = s >= 9 ? 3 : (s >= 6 ? 2 : (s >= 3 ? 1 : 0));
    var msg;
    if (s === 10) msg = 'Превосходно! Ты отлично сравниваешь многозначные числа!';
    else if (s >= 8) msg = 'Очень хорошо! Ещё чуть-чуть — и будет идеально.';
    else if (s >= 5) msg = 'Неплохо! Помни: сначала смотрим, сколько в числах цифр, а потом сравниваем по разрядам, начиная со старшего.';
    else msg = 'Давай потренируемся ещё! Сравнивай числа по разрядам, начиная со старшего.';

    ui.result.innerHTML = '';
    ui.result.appendChild(el('h2', '', 'Результат'));
    var starsEl = el('div', 'sr-stars');
    starsEl.textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
    starsEl.setAttribute('aria-label', 'Звёзд: ' + stars + ' из 3');
    ui.result.appendChild(starsEl);
    ui.result.appendChild(el('p', '', 'Правильных ответов: ' + s + ' из ' + TOTAL_ROUNDS));
    ui.result.appendChild(el('p', '', msg));
    var again = el('button', 'sr-next', 'Играть ещё раз');
    again.type = 'button';
    again.style.marginTop = '14px';
    again.addEventListener('click', startGame);
    ui.result.appendChild(again);
    again.focus({ preventScroll: true });
  }

  function startGame() {
    state.rounds = buildPlan();
    state.index = 0;
    state.score = 0;
    state.answered = false;
    ui.result.classList.add('sr-hidden');
    ui.play.classList.remove('sr-hidden');
    showRound();
  }

  /* ---------- Клавиатура ---------- */
  function onKey(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;

    var playing = state.index < TOTAL_ROUNDS && !ui.play.classList.contains('sr-hidden');

    if (e.key === 'Enter' || e.key === ' ') {
      if (playing && state.answered) {
        e.preventDefault();
        nextRound();
      }
      return;
    }

    if (!playing || state.answered) return;

    var sign = null;
    if (e.key === '>' || e.code === 'Period' || e.code === 'NumpadDecimal' || e.key === 'ArrowRight') sign = '>';
    else if (e.key === '<' || e.code === 'Comma' || e.key === 'ArrowLeft') sign = '<';
    else if (e.key === '=' || e.code === 'Equal' || e.code === 'NumpadEqual' || e.key === 'ArrowDown') sign = '=';

    if (sign) {
      e.preventDefault();
      answer(sign);
    }
  }

  /* ---------- Запуск ---------- */
  function init() {
    injectStyles();
    buildUI(getContainer());
    document.addEventListener('keydown', onKey);
    startGame();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
