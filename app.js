'use strict';

const $  = (id)  => document.getElementById(id);
const $$ = (sel) => document.querySelectorAll(sel);

function filterCards(predicate) {
  $$('#productsGrid .product-card').forEach(
    (card) => card.classList.toggle('hidden', !predicate(card))
  );
}

function show(el) { el.style.display = ''; }
function hide(el) { el.style.display = 'none'; }

const Cart = (() => {
  let count = 0;
  let timer = null;
  let countEl, toastEl;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.style.display = '';
    toastEl.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => {
      toastEl.classList.remove('show');
      setTimeout(() => hide(toastEl), 300);
    }, 2500);
  }

  function bumpCount() {
    countEl.textContent = ++count;
    countEl.classList.remove('bump');
    void countEl.offsetWidth;
    countEl.classList.add('bump');
  }

  function onCartClick(e) {
    const btn = e.target.closest('.add-to-cart-btn');
    if (!btn) return;
    bumpCount();
    showToast(`✓ «${btn.dataset.name}» додано до кошика`);
    btn.textContent = 'Додано ✓';
    btn.classList.add('added');
    btn.disabled = true;
    setTimeout(() => {
      btn.textContent = 'До кошика';
      btn.classList.remove('added');
      btn.disabled = false;
    }, 2000);
  }

  return {
    init() {
      countEl = $('cartCount');
      toastEl = $('cartToast');
      $('productsGrid')?.addEventListener('click', onCartClick);
    }
  };
})();

const CategoryFilter = (() => {
  let active = null;

  function onCategoryClick(e) {
    e.preventDefault();
    const link = e.target.closest('[data-category]');
    if (!link) return;

    const cat = link.dataset.category;
    $$('[data-category].active').forEach((el) => el.classList.remove('active'));

    if (active === cat) {
      active = null;
      filterCards(() => true);
      return;
    }

    active = cat;
    link.classList.add('active');
    filterCards((card) => card.dataset.category === cat);
    $('products')?.scrollIntoView({ behavior: 'smooth' });
  }

  return {
    init() {
      document.querySelector('.categories-grid')?.addEventListener('click', onCategoryClick);
    }
  };
})();

const Search = (() => {
  let input, banner, bannerTxt;

  function clearSearch() {
    input.value = '';
    hide(banner);
    filterCards(() => true);
  }

  function doSearch(q) {
    if (!q) return clearSearch();
    const ql = q.toLowerCase();
    let found = 0;
    filterCards((card) => {
      const match = card.querySelector('.product-name')
        ?.textContent.toLowerCase().includes(ql) ?? false;
      if (match) found++;
      return match;
    });
    bannerTxt.textContent = `Пошук: «${q}» — знайдено ${found} товар(ів)`;
    show(banner);
  }

  return {
    init() {
      input     = $('searchInput');
      banner    = $('searchBanner');
      bannerTxt = $('searchBannerText');

      $('searchForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        doSearch(input.value.trim());
        $('products')?.scrollIntoView({ behavior: 'smooth' });
      });
      input?.addEventListener('input', () => { if (!input.value.trim()) clearSearch(); });
      $('searchClearBtn')?.addEventListener('click', clearSearch);
    }
  };
})();

const ContactForm = (() => {
  const MAX      = 500;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const FIELDS = [
    {
      key: 'name',
      validate: (v) =>
        !v.trim()           ? "Ім'я є обов'язковим полем" :
        v.trim().length < 2 ? "Ім'я має містити щонайменше 2 символи" : null,
    },
    {
      key: 'email',
      validate: (v) =>
        !v.trim()                ? "Email є обов'язковим полем" :
        !EMAIL_RE.test(v.trim()) ? 'Введіть коректний email (наприклад: user@mail.com)' : null,
    },
    {
      key: 'message',
      validate: (v) =>
        !v.trim()            ? "Повідомлення є обов'язковим полем" :
        v.trim().length < 10 ? 'Повідомлення має містити щонайменше 10 символів' :
        v.length > MAX       ? `Максимальна довжина — ${MAX} символів` : null,
    },
  ];

  const refs = {};

  function setFieldState(key, err) {
    refs[key].input.classList.toggle('error', !!err);
    refs[key].input.classList.toggle('valid', !err);
    refs[key].error.textContent = err ?? '';
  }

  function validateField(key) {
    const err = FIELDS.find((f) => f.key === key).validate(refs[key].input.value);
    setFieldState(key, err);
    return !err;
  }

  function updateCharCount() {
    const len = refs.message.input.value.length;
    refs.charCount.textContent = `${len} / ${MAX} символів`;
    refs.charCount.style.color = len > MAX ? 'var(--c-red)' : '#888';
  }

  function onInput(e) {
    const key = e.target.dataset.field;
    if (!key) return;
    validateField(key);
    if (key === 'message') updateCharCount();
  }

  function onSubmit(e) {
    e.preventDefault();
    const valid = FIELDS.every(({ key }) => validateField(key));
    if (!valid) {
      const first = FIELDS.find(({ key }) => refs[key].input.classList.contains('error'));
      refs[first.key].input.focus();
      return;
    }

    refs.submitBtn.disabled    = true;
    refs.submitBtn.textContent = 'Надсилання...';

    setTimeout(() => {
      hide(refs.form);
      show(refs.successBox);
    }, 800);
  }

  function resetForm() {
    refs.form.reset();
    show(refs.form);
    hide(refs.successBox);
    FIELDS.forEach(({ key }) => setFieldState(key, null));
    refs.submitBtn.disabled    = false;
    refs.submitBtn.textContent = 'Надіслати повідомлення';
    updateCharCount();
  }

  return {
    init() {
      const form = $('contactForm');
      if (!form) return;

      refs.form       = form;
      refs.successBox = $('formSuccess');
      refs.submitBtn  = $('submitBtn');
      refs.charCount  = $('charCount');

      hide(refs.successBox);

      FIELDS.forEach(({ key }) => {
        const input = $(`${key}Input`);
        input.dataset.field = key;
        refs[key] = { input, error: $(`${key}Error`) };
      });

      form.addEventListener('input',  onInput);
      form.addEventListener('submit', onSubmit);
      $('resetFormBtn')?.addEventListener('click', resetForm);
      updateCharCount();
    }
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  Cart.init();
  CategoryFilter.init();
  Search.init();
  ContactForm.init();
});