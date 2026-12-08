(function () {
  'use strict';

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- 1. Шапка: фон при скролле и мобильное меню ---------- */
  const header = $('#header');
  const burger = $('#burger');
  const nav = $('#nav');
  const toTop = $('#toTop');

  // Две версии иконки бургера: обычная и «закрыть»
  const burgerIcon = burger.querySelector('.burger__icon');
  const ICON_MENU = 'assets/icons/menu-ink.svg';
  const ICON_CLOSE = 'assets/icons/close-ink.svg';

  const onScrollHeader = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 12);
    toTop.classList.toggle('is-visible', window.scrollY > 600);
    highlightNav();
  };

  burger.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(isOpen));
    burger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    burgerIcon.src = isOpen ? ICON_CLOSE : ICON_MENU;
  });

  nav.addEventListener('click', (event) => {
    if (event.target.closest('a') && nav.classList.contains('is-open')) {
      burger.click();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) burger.click();
  });

  /* ---------- 2. Подсветка активного пункта меню ---------- */
  const navLinks = $$('.nav__link');
  const sections = navLinks
    .map((link) => $(link.getAttribute('href')))
    .filter(Boolean);

  function highlightNav() {
    const offset = window.innerHeight * 0.35;
    let current = null;

    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= offset) current = section.id;
    });

    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === '#' + current);
    });
  }

  /* ---------- 3. Появление блоков при скролле ---------- */
  const revealItems = $$('[data-reveal]');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const delay = Number(el.dataset.revealDelay || 0);
        setTimeout(() => el.classList.add('is-visible'), delay);
        revealObserver.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    revealItems.forEach((el) => revealObserver.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- 4. Анимированные счётчики ---------- */
  const counters = $$('[data-count]');

  function formatNumber(value, decimals) {
    const fixed = value.toFixed(decimals);
    const [int, frac] = fixed.split('.');
    const spaced = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return frac ? spaced + ',' + frac : spaced;
  }

  function animateCounter(el) {
    const target = parseFloat(el.dataset.count);
    const decimals = Number(el.dataset.decimals || 0);
    const suffix = el.dataset.suffix || '';
    const duration = 1400;
    const start = performance.now();

    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      // easeOutCubic — плавное замедление
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatNumber(target * eased, decimals) + suffix;
      if (progress < 1) requestAnimationFrame(frame);
      else el.textContent = formatNumber(target, decimals) + suffix;
    }
    requestAnimationFrame(frame);
  }

  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      });
    }, { threshold: 0.6 });

    counters.forEach((el) => counterObserver.observe(el));
  } else {
    counters.forEach(animateCounter);
  }

  /* ---------- 5. Переключатель «месяц / год» в тарифах ---------- */
  const switchButtons = $$('.switch__btn');
  const planValues = $$('.plan__value');

  switchButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const period = button.dataset.period;

      switchButtons.forEach((btn) => {
        const active = btn === button;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      planValues.forEach((value) => {
        value.textContent = formatNumber(Number(value.dataset[period]), 0);
      });
    });
  });

  /* ---------- 6. Кнопка тарифа подставляет его в форму ---------- */
  const planSelect = $('#plan');

  $$('[data-plan]').forEach((button) => {
    button.addEventListener('click', () => {
      planSelect.value = button.dataset.plan;
      toast(`Выбран тариф «${button.dataset.plan}»`);
    });
  });

  /* ---------- 7. Маска телефона ---------- */
  const phoneInput = $('#phone');

  phoneInput.addEventListener('input', () => {
    let digits = phoneInput.value.replace(/\D/g, '');
    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    if (!digits.startsWith('7')) digits = '7' + digits;

    const a = digits.slice(1, 4);
    const b = digits.slice(4, 7);
    const c = digits.slice(7, 9);
    const d = digits.slice(9, 11);

    let out = '+7';
    if (a) out += ` (${a}`;
    if (a.length === 3) out += ')';
    if (b) out += ` ${b}`;
    if (c) out += `-${c}`;
    if (d) out += `-${d}`;

    phoneInput.value = digits.length > 1 ? out : '+7 ';
  });

  /* ---------- 8. Валидация и отправка формы ---------- */
  const form = $('#orderForm');
  const formSuccess = $('#formSuccess');

  const rules = {
    name:    { test: (v) => v.trim().length >= 2,               message: 'Укажите имя (минимум 2 символа)' },
    company: { test: (v) => v.trim().length >= 2,               message: 'Укажите название компании' },
    phone:   { test: (v) => v.replace(/\D/g, '').length === 11, message: 'Введите телефон полностью' },
    email:   { test: (v) => /^[^\s@]+@[^\s@]+\.[a-zа-я]{2,}$/i.test(v.trim()), message: 'Проверьте адрес e-mail' },
    agree:   { test: (v, el) => el.checked,                     message: 'Нужно согласие на обработку данных' }
  };

  function setError(name, message) {
    const field = form.elements[name];
    const errorBox = form.querySelector(`[data-error-for="${name}"]`);

    if (field && field.type !== 'checkbox') {
      field.classList.toggle('is-invalid', Boolean(message));
      field.setAttribute('aria-invalid', String(Boolean(message)));
    }
    if (errorBox) errorBox.textContent = message || '';
  }

  function validateField(name) {
    const rule = rules[name];
    if (!rule) return true;

    const field = form.elements[name];
    const value = field.type === 'checkbox' ? '' : field.value;
    const valid = rule.test(value, field);

    setError(name, valid ? '' : rule.message);
    return valid;
  }

  Object.keys(rules).forEach((name) => {
    const field = form.elements[name];
    const eventName = field.type === 'checkbox' ? 'change' : 'blur';
    field.addEventListener(eventName, () => validateField(name));
    field.addEventListener('input', () => {
      if (field.classList.contains('is-invalid')) validateField(name);
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const results = Object.keys(rules).map(validateField);
    const firstInvalid = form.querySelector('.is-invalid, [aria-invalid="true"]');

    if (results.includes(false)) {
      if (firstInvalid) firstInvalid.focus({ preventScroll: true });
      toast('Проверьте выделенные поля');
      return;
    }

    // Демонстрационная отправка: здесь мог бы быть fetch() к API
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitBtnHTML = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Отправляем…';

    setTimeout(() => {
      $('[data-success-name]').textContent = form.elements.name.value.trim().split(' ')[0];
      formSuccess.hidden = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitBtnHTML;
      toast('Заявка отправлена — мы свяжемся с вами');
    }, 900);
  });

  /* ---------- 9. Тост-уведомления ---------- */
  const toastEl = $('#toast');
  let toastTimer = null;

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

  /* Ссылка на политику внутри label не должна переключать чекбокс */
  const policyLink = $('.check__text a');
  if (policyLink) {
    policyLink.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      toast('Политика обработки данных предоставляется по запросу');
    });
  }

  /* ---------- 10. Кнопка «наверх» и год в футере ---------- */
  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('#year').textContent = new Date().getFullYear();

  /* ---------- 11. Плавная прокрутка с учётом высоты шапки ---------- */
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href');
      if (id === '#' || id.length < 2) return;

      const target = document.querySelector(id);
      if (!target) return;

      event.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top, behavior: 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  /* ---------- 12. Инициализация ---------- */
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();
})();
