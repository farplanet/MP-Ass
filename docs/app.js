const examples = [
  ['101', 'Настольная лампа «Север»', 5, 'Свет мягкий, на рабочем столе места почти не занимает.', 'Три уровня яркости.'],
  ['102', 'Органайзер «Клён»', 4, 'Удобный, но хотелось бы больше отделений.', 'В модели четыре отделения.'],
  ['103', 'Подставка «Волна»', 2, 'Одна ножка повреждена, подставка качается.', ''],
  ['104', 'Настольная лампа «Север»', 3, 'Коробка помялась при доставке, лампа работает.', 'Три уровня яркости.'],
  ['105', 'Органайзер «Клён»', 5, '', 'В модели четыре отделения.'],
  ['201', 'Термокружка «Маяк»', 5, 'Крышка закрывается плотно, в сумке ничего не пролилось.', 'Объём 450 мл, крышка с фиксатором.'],
  ['202', 'Термокружка «Маяк»', 3, 'Кружка удобная, но в подстаканник моей машины не поместилась.', 'Диаметр основания 74 мм.'],
  ['203', 'Контейнер «Лён»', 4, 'Размер подошёл, но на крышке осталась наклейка, которую трудно снять.', 'Объём контейнера 1,2 л.'],
  ['204', 'Контейнер «Лён»', 1, 'Получил контейнер с трещиной на дне. Пользоваться невозможно.', ''],
  ['205', 'Подставка «Волна»', 5, 'Ноутбук стоит устойчиво, угол удобно регулировать.', 'Шесть положений наклона.'],
  ['206', 'Подставка «Волна»', 2, 'В коробке не было одной силиконовой накладки.', 'Четыре накладки входят в комплект.'],
  ['207', 'Настольная лампа «Север»', 4, 'Сама лампа понравилась, заказ пришёл на два дня позже.', 'Три уровня яркости.'],
  ['208', 'Коврик для стола «Туман»', 5, 'Плотный, края ровные. Мышь ходит плавно.', 'Размер коврика 80 × 40 см.'],
  ['209', 'Коврик для стола «Туман»', 3, '', 'Размер коврика 80 × 40 см.'],
  ['210', 'Органайзер «Клён»', 1, 'Прислали другой цвет. Как оформить возврат?', 'В модели четыре отделения.']
];
const key = 'mp-ass-demo-v1';
const initial = {
  reviews: examples.map(([sku, product, rating, message, fact], id) => ({
    id, sku, product, rating, message, fact, draft: '', status: 'Новый'
  })),
  rules: { tone: 'Дружелюбный', signature: '', blocked: '' },
  history: []
};
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved) return initial;

    const existingIds = new Set(saved.reviews.map(review => review.id));
    saved.reviews.push(...initial.reviews.filter(review => !existingIds.has(review.id)));
    return saved;
  } catch {
    return initial;
  }
}
const state = restore();
const selected = new Set();
const byId = id => document.getElementById(id);
let view = 'inbox';
let active = null;
let selecting = false;
const titles = { inbox: 'Отзывы', archive: 'Архив', rules: 'Правила ответов', history: 'История' };

function save(message = '') {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    byId('notice').textContent = message;
  } catch {
    byId('notice').textContent = 'Браузер заблокировал сохранение. Изменения доступны до перезагрузки.';
  }
}

function log(review, action) {
  state.history.unshift({ product: review.product, action, at: new Date().toLocaleString('ru-RU') });
}

function generate(review) {
  const opening = state.rules.tone === 'Деловой' ? 'Благодарим за обратную связь.' : 'Спасибо, что поделились впечатлением!';
  let detail = 'Благодарим за оценку товара.';
  if (review.rating <= 2) {
    detail = review.source === 'yandex-market'
      ? 'Нам жаль, что покупка не оправдала ожиданий. По вопросам заказа можно обратиться в поддержку Маркета через кабинет покупателя.'
      : 'Сожалеем, что товар пришёл в таком состоянии. По вопросам заказа можно обратиться в поддержку Ozon через карточку заказа.';
  } else if (review.rating < 5) {
    detail = review.message.includes('отделений') ? review.fact : 'Учтём ваше замечание.';
  } else if (review.message) {
    detail = review.sku === '101'
      ? 'Рады, что товар подошёл для вашего рабочего места.'
      : 'Рады, что вы довольны покупкой.';
  }
  review.draft = [opening, detail, state.rules.signature].filter(Boolean).join(' ');
  review.status = 'Черновик';
  log(review, 'Создан черновик');
}

function node(tag, value = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = value;
  element.className = className;
  return element;
}

function action(label, handler, className = '') {
  const button = node('button', label, className);
  button.type = 'button';
  button.onclick = handler;
  return button;
}

function render() {
  byId('title').textContent = titles[view];
  const queueVisible = view === 'inbox' || view === 'archive';
  byId('queue').hidden = !queueVisible;
  byId('rules').hidden = view !== 'rules';
  byId('history').hidden = view !== 'history';
  for (const button of document.querySelectorAll('[data-view]')) {
    button.setAttribute('aria-current', String(button.dataset.view === view));
  }
  if (view === 'history') {
    byId('history').replaceChildren(...(state.history.length
      ? state.history.map(event => node('p', event.at + ' · ' + event.product + ' · ' + event.action))
      : [node('p', 'Действий пока нет.')]));
  }
  if (!queueVisible) return;

  const archived = view === 'archive';
  const query = byId('search').value.trim().toLowerCase();
  const rating = byId('rating').value;
  const reviews = state.reviews.filter(review =>
    (review.status === 'Опубликовано в демо') === archived &&
    (!rating || String(review.rating) === rating) &&
    [review.product, review.sku, review.message].some(value => value.toLowerCase().includes(query)));
  const eligible = archived ? [] : reviews.filter(review => !review.draft.trim());
  const eligibleIds = new Set(eligible.map(review => review.id));
  for (const id of selected) {
    if (!eligibleIds.has(id)) selected.delete(id);
  }
  const showSelection = selecting && !archived;
  byId('selection-tools').hidden = archived;
  byId('start-selection').hidden = showSelection;
  byId('start-selection').disabled = !eligible.length;
  for (const id of ['batch', 'select-all', 'clear-selection', 'cancel-selection', 'selection-count']) {
    byId(id).hidden = !showSelection;
  }
  const updateSelection = () => {
    byId('batch').disabled = !selected.size;
    byId('clear-selection').disabled = !selected.size;
    byId('select-all').disabled = selected.size === eligible.length;
    byId('selection-count').textContent = 'Выбрано: ' + selected.size;
  };
  updateSelection();
  byId('start-selection').onclick = () => {
    selecting = true;
    render();
  };
  byId('select-all').onclick = () => {
    for (const review of eligible) selected.add(review.id);
    render();
  };
  byId('clear-selection').onclick = () => {
    selected.clear();
    render();
  };
  byId('cancel-selection').onclick = () => {
    selecting = false;
    selected.clear();
    render();
  };
  const list = byId('list');
  list.replaceChildren();
  if (!reviews.some(review => review.id === active)) active = reviews[0]?.id;
  for (const review of reviews) {
    const row = node('div', '', 'row' + (review.id === active ? ' active' : ''));
    if (showSelection && eligibleIds.has(review.id)) {
      const checkbox = node('input');
      checkbox.type = 'checkbox';
      checkbox.checked = selected.has(review.id);
      checkbox.setAttribute('aria-label', 'Выбрать отзыв о товаре ' + review.product);
      checkbox.onchange = () => {
        if (checkbox.checked) selected.add(review.id);
        else selected.delete(review.id);
        updateSelection();
      };
      row.append(checkbox);
    }
    const open = action(review.product, () => { active = review.id; render(); });
    open.append(node('small', '★ ' + review.rating + ' · ' + review.status + (review.source ? ' · Яндекс Маркет' : '')));
    row.append(open);
    list.append(row);
  }
  byId('batch').onclick = () => {
    const targets = eligible.filter(review => selected.has(review.id) && !review.draft.trim());
    if (!targets.length) return;
    for (const review of targets) generate(review);
    selected.clear();
    selecting = false;
    save('Черновики готовы: ' + targets.length);
    render();
  };
  renderEditor(reviews.find(review => review.id === active));
}

function normalizeBlockedText(value) {
  return value.normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/(^| )телеграмм?(?:е|а|у|ом)?(?= |$)/g, '$1telegram')
    .trim();
}

function renderEditor(review) {
  const editor = byId('editor');
  editor.replaceChildren();
  if (!review) {
    editor.append(node('p', 'Нет отзывов по этим условиям.'));
    return;
  }
  editor.append(node('h2', review.product), node('p', 'SKU ' + review.sku + ' · ★ ' + review.rating, 'stars'),
    node('p', review.message || 'Покупатель оставил оценку без текста.'));
  if (review.createdAt) editor.append(node('p', new Date(review.createdAt).toLocaleDateString('ru-RU'), 'muted'));
  if (review.fact) editor.append(node('p', 'О товаре: ' + review.fact, 'muted'));
  const published = review.status === 'Опубликовано в демо';
  const draft = node('textarea');
  draft.value = review.draft;
  draft.disabled = published;
  const label = node('label', published ? 'Опубликованный ответ' : 'Черновик ответа');
  label.append(draft);
  editor.append(label);
  if (published) return;

  const controls = node('div', '', 'actions');
  const publish = action('Подтвердить публикацию', () => {
    if (!review.draft.trim() || review.status === 'Опубликовано в демо') return;
    const response = normalizeBlockedText(review.draft);
    const match = state.rules.blocked.split(',').find(rule => {
      const phrase = normalizeBlockedText(rule);
      return phrase && response.includes(phrase);
    });
    if (match) {
      byId('notice').textContent = 'Публикация заблокирована. Уберите из ответа стоп-фразу: ' + match.trim();
      return;
    }
    review.status = 'Опубликовано в демо';
    selected.delete(review.id);
    log(review, review.status);
    save(review.status);
    render();
  }, 'primary');
  publish.disabled = !review.draft.trim();
  draft.oninput = () => {
    review.draft = draft.value;
    if (review.status === 'Новый') review.status = 'Черновик';
    publish.disabled = !review.draft.trim();
    save();
  };
  controls.append(action('Сгенерировать черновик', () => {
    generate(review); save('Черновик готов к проверке.'); render();
  }), action('Требует внимания', () => {
    review.status = 'Требует внимания';
    log(review, review.status);
    save('Отзыв отмечен для ручной проверки.');
    render();
  }), publish);
  editor.append(controls);
}

const rulesForm = byId('rules');
for (const [name, value] of Object.entries(state.rules)) rulesForm.elements[name].value = value;
rulesForm.onsubmit = event => {
  event.preventDefault();
  state.rules = Object.fromEntries(new FormData(rulesForm));
  save('Правила сохранены.');
};
for (const button of document.querySelectorAll('[data-view]')) {
  button.onclick = () => {
    view = button.dataset.view;
    selecting = false;
    selected.clear();
    byId('notice').textContent = '';
    render();
  };
}
byId('search').oninput = render;
byId('rating').onchange = render;
render();

function importMarketReviews(file) {
  if (file?.source !== 'yandex-market' || !/^\d+$/.test(file.businessId) || !Array.isArray(file.reviews)) {
    throw new Error('Выберите JSON-файл, созданный скриптом выгрузки MP-Ass.');
  }
  const ids = new Set(state.reviews.map(review => review.id));
  const added = [];
  for (const item of file.reviews) {
    if (!item || typeof item.id !== 'string' || !/^\d+$/.test(item.id) ||
        typeof item.sku !== 'string' || typeof item.message !== 'string' ||
        !Number.isInteger(item.rating) || item.rating < 1 || item.rating > 5) {
      throw new Error('В файле есть отзыв с некорректными полями.');
    }
    const id = 'yandex-market:' + file.businessId + ':' + item.id;
    if (ids.has(id)) continue;
    ids.add(id);
    added.push({
      id, source: file.source, sku: item.sku, product: item.sku ? 'Товар ' + item.sku : 'Товар без артикула',
      message: item.message, rating: item.rating, fact: '', draft: '', status: 'Новый',
      createdAt: typeof item.createdAt === 'string' && Number.isFinite(Date.parse(item.createdAt)) ? item.createdAt : ''
    });
  }
  if (!added.length) return 0;
  const reviews = [...added, ...state.reviews];
  localStorage.setItem(key, JSON.stringify({...state, reviews}));
  state.reviews = reviews;
  active = added[0].id;
  return added.length;
}

byId('import-market').onclick = () => byId('market-file').click();
byId('market-file').onchange = async event => {
  const input = event.currentTarget;
  const file = input.files[0];
  if (!file) return;
  input.value = '';
  try {
    const count = importMarketReviews(JSON.parse(await file.text()));
    if (count) {
      view = 'inbox';
      selecting = false;
      selected.clear();
      byId('search').value = '';
      byId('rating').value = '';
      render();
    }
    byId('notice').textContent = count ? 'Добавлено отзывов Яндекс Маркета: ' + count : 'Новых отзывов в файле нет.';
  } catch (error) {
    byId('notice').textContent = 'Импорт не выполнен. ' + error.message;
  }
};
