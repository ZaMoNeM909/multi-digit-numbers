/*
 * zapis.js — игра «Запись многозначных чисел» (слова → цифры).
 * Ученик читает число, записанное словами, и вводит его цифрами.
 * Требуется window.Num из js/common.js (toWords, format, rand, shuffle).
 */
(function () {
  'use strict';

  // Количество раундов в одной игре
  var TOTAL_ROUNDS = 10;
  // Доля заданий с нулями внутри числа
  var ZERO_SHARE = 0.4;

  // Получение элемента по id
  function $(id) {
    return document.getElementById(id);
  }

  // Ссылки на элементы страницы
  var el = {
    questionNumber: $('question-number'),
    questionTotal: $('question-total'),
    scoreCorrect: $('score-correct'),
    scoreWrong: $('score-wrong'),
    taskWords: $('task-words'),
    answerInput: $('answer-input'),
    checkBtn: $('check-btn'),
    feedback: $('feedback'),
    nextBtn: $('next-btn'),
    gameBoard: $('game-board'),
    result: $('result'),
    resultText: $('result-text'),
    restartBtn: $('restart-btn')
  };

  // Мягкий отказ, если нет общей библиотеки
  var Num = window.Num;
  if (!Num || typeof Num.toWords !== 'function' || typeof Num.format !== 'function' ||
      typeof Num.rand !== 'function') {
    if (el.feedback) {
      el.feedback.className = 'feedback feedback--wrong';
      el.feedback.textContent = 'Не удалось загрузить игру: не найден файл js/common.js. Обновите страницу.';
    }
    if (el.checkBtn) { el.checkBtn.disabled = true; }
    if (el.answerInput) { el.answerInput.disabled = true; }
    return;
  }

  // Проверяем, что все нужные элементы есть на странице
  var missing = [];
  Object.keys(el).forEach(function (key) {
    if (!el[key]) { missing.push(key); }
  });
  if (missing.length) {
    if (el.feedback) {
      el.feedback.className = 'feedback feedback--wrong';
      el.feedback.textContent = 'Ошибка страницы: не найдены элементы игры.';
    }
    if (window.console) { console.error('zapis.js: нет элементов', missing); }
    return;
  }

  // ---------- Диапазон чисел ----------

  // Многозначные числа от тысячи до миллиона (не включая)
  var MIN = 1000;
  var MAX = 999999;

  // ---------- Генерация чисел ----------

  // Число без требования нулей внутри
  function randomPlain() {
    return Num.rand(MIN, MAX);
  }

  // Число с хотя бы одним нулём внутри (не в старшем разряде)
  function randomWithInnerZeros() {
    var digitsCount = String(Num.rand(MIN, MAX)).length;
    for (var attempt = 0; attempt < 50; attempt++) {
      var digits = [Num.rand(1, 9)];
      for (var i = 1; i < digitsCount; i++) {
        // Примерно половина разрядов — нули, чтобы «пустых» разрядов было много
        digits.push(Math.random() < 0.5 ? 0 : Num.rand(1, 9));
      }
      // Нуль должен стоять внутри числа (между ненулевыми цифрами)
      var str = digits.join('');
      var trimmed = str.replace(/0+$/, '');
      if (trimmed.indexOf('0') !== -1) {
        var n = parseInt(str, 10);
        if (n >= MIN && n <= MAX) { return n; }
      }
    }
    // Запасной вариант: явно вставляем нуль во второй разряд слева
    var base = String(randomPlain()).split('');
    base[1] = '0';
    if (base[base.length - 1] === '0') { base[base.length - 1] = String(Num.rand(1, 9)); }
    return parseInt(base.join(''), 10);
  }

  // Набор чисел на всю игру: без повторов, ~40% с нулями внутри
  function buildTasks() {
    var zeroCount = Math.round(TOTAL_ROUNDS * ZERO_SHARE);
    var list = [];
    var used = {};
    var guard = 0;
    while (list.length < TOTAL_ROUNDS && guard < 1000) {
      guard++;
      var n = list.length < zeroCount ? randomWithInnerZeros() : randomPlain();
      if (!used[n]) {
        used[n] = true;
        list.push(n);
      }
    }
    return typeof Num.shuffle === 'function' ? Num.shuffle(list) : list;
  }

  // ---------- Вспомогательные функции ----------

  // Первая буква — заглавная
  function capitalize(text) {
    text = String(text || '');
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  // Убираем все пробелы, в том числе неразрывные
  function normalize(value) {
    return String(value || '').replace(/[\s  ]/g, '');
  }

  // Подходящее ободряющее слово по результату
  function phraseFor(score) {
    if (score === TOTAL_ROUNDS) { return 'Отлично! Ты настоящий мастер записи чисел!'; }
    if (score >= 8) { return 'Очень хорошо! Ещё чуть-чуть — и будет идеально.'; }
    if (score >= 5) { return 'Неплохо! Потренируйся ещё, и всё получится.'; }
    return 'Не сдавайся! Внимательно следи за нулями в пустых разрядах и попробуй снова.';
  }

  // ---------- Состояние игры ----------

  var state = {
    tasks: [],
    round: 0,
    correct: 0,
    wrong: 0,
    current: 0,
    checked: false
  };

  // Показ/скрытие элемента
  function show(node) { node.hidden = false; node.style.display = ''; }
  function hide(node) { node.hidden = true; node.style.display = 'none'; }

  function setFeedback(text, modifier) {
    el.feedback.className = modifier ? 'feedback feedback--' + modifier : 'feedback';
    el.feedback.textContent = text;
  }

  function updateScore() {
    el.scoreCorrect.textContent = String(state.correct);
    el.scoreWrong.textContent = String(state.wrong);
  }

  // ---------- Ход игры ----------

  function startGame() {
    state.tasks = buildTasks();
    state.round = 0;
    state.correct = 0;
    state.wrong = 0;
    el.questionTotal.textContent = String(TOTAL_ROUNDS);
    updateScore();
    hide(el.result);
    show(el.gameBoard);
    startRound();
  }

  function startRound() {
    state.current = state.tasks[state.round];
    state.checked = false;

    el.questionNumber.textContent = String(state.round + 1);
    el.taskWords.textContent = capitalize(Num.toWords(state.current));

    el.answerInput.value = '';
    el.answerInput.disabled = false;
    el.answerInput.readOnly = false;
    el.answerInput.classList.remove('wrong', 'correct');

    setFeedback('', '');
    show(el.checkBtn);
    hide(el.nextBtn);

    el.answerInput.focus();
  }

  function checkAnswer() {
    if (state.checked) { return; }

    var answer = normalize(el.answerInput.value);

    // Пустой ответ — мягкая подсказка без потери очка
    if (answer === '') {
      setFeedback('Напиши число цифрами в поле ответа.', '');
      el.answerInput.focus();
      return;
    }
    // Не только цифры — тоже мягкая подсказка
    if (!/^\d+$/.test(answer)) {
      setFeedback('Используй только цифры, без букв и знаков. Пробелы между классами можно ставить.', '');
      el.answerInput.focus();
      return;
    }

    state.checked = true;
    var n = state.current;

    if (answer === String(n)) {
      state.correct++;
      el.answerInput.classList.add('correct');
      setFeedback('Верно! ' + Num.format(n), 'correct');
    } else {
      state.wrong++;
      el.answerInput.classList.add('wrong');
      setFeedback(
        'Неверно. Правильно: ' + Num.format(n) +
        '. Подсказка: если какого-то разряда в числе нет, на его месте пишем 0.',
        'wrong'
      );
    }
    updateScore();

    // Блокируем ввод и показываем кнопку «Дальше»
    el.answerInput.readOnly = true;
    el.answerInput.disabled = true;
    hide(el.checkBtn);
    show(el.nextBtn);
    el.nextBtn.focus();
  }

  function nextRound() {
    if (!state.checked) { return; }
    state.round++;
    if (state.round >= TOTAL_ROUNDS) {
      finishGame();
    } else {
      startRound();
    }
  }

  function finishGame() {
    hide(el.gameBoard);
    show(el.result);
    el.resultText.textContent = 'Правильно: ' + state.correct + ' из ' + TOTAL_ROUNDS + '. ' +
      phraseFor(state.correct);
    el.restartBtn.focus();
  }

  // ---------- Обработчики событий ----------

  el.checkBtn.addEventListener('click', checkAnswer);
  el.nextBtn.addEventListener('click', nextRound);
  el.restartBtn.addEventListener('click', startGame);

  // Проверка по Enter в поле ввода
  el.answerInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      checkAnswer();
    }
  });

  // Запуск игры
  startGame();
})();
