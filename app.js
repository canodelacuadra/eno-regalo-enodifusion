/*
 * EnoRegalo · Enodifusion
 * Wizard de solicitud del bono regalo. Sin dependencias.
 */
(function () {
  'use strict';

  var DATA = window.ENOREGALO_DATA;
  if (!DATA) {
    return;
  }

  var STORAGE_KEY = 'enoregalo.draft.v1';
  var MAX_PERSONAS = 20;
  var TOTAL_STEPS = 4;

  var $ = function (selector, root) {
    return (root || document).querySelector(selector);
  };
  var $$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  function createState() {
    return {
      step: 1,
      cataId: null,
      personas: 1,
      agasajados: { nombres: '', email: '', telefono: '' },
      comprador: { nombre: '', email: '', telefono: '' },
      observaciones: '',
      acepta: false,
      canal: 'email',
      submitted: false
    };
  }

  var state = createState();
  var draftStep = 1;

  var els = {
    form: $('#wizard'),
    steps: $$('.step'),
    progress: $$('.progress-step'),
    cataList: $('#cata-list'),
    next1: $('#next-1'),
    personas: $('#personas'),
    personasHint: $('#personas-hint'),
    chosenCata: $('#chosen-cata'),
    estimate: $('#estimate-2'),
    obsCount: $('#obs-count'),
    draftNotice: $('#draft-notice')
  };

  /* Utilidades ------------------------------------------------------------- */

  function formatPrice(value) {
    try {
      return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 2
      }).format(value);
    } catch (error) {
      return value + ' €';
    }
  }

  function personasWord(n) {
    return n === 1 ? 'persona' : 'personas';
  }

  function currentCata() {
    for (var i = 0; i < DATA.catas.length; i++) {
      if (DATA.catas[i].id === state.cataId) {
        return DATA.catas[i];
      }
    }
    return null;
  }

  function totalEstimado() {
    var cata = currentCata();
    return cata ? cata.precio * state.personas : 0;
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  }

  function isPhone(value) {
    var digits = value.replace(/\D/g, '');
    return digits.length >= 6 && /^[+\d][\d\s().-]*$/.test(value.trim());
  }

  function whatsappNumber() {
    return (DATA.negocio.whatsapp || '').replace(/\D/g, '');
  }

  function displayPhone() {
    var number = whatsappNumber();
    if (number.length === 11 && number.slice(0, 2) === '34') {
      var local = number.slice(2);
      return '+34 ' + local.slice(0, 3) + ' ' + local.slice(3, 5) + ' ' + local.slice(5, 7) + ' ' + local.slice(7);
    }
    return '+' + number;
  }

  /* Errores ---------------------------------------------------------------- */

  function showError(fieldId, message) {
    var input = document.getElementById(fieldId);
    if (input) {
      input.setAttribute('aria-invalid', 'true');
    }
    var error = document.getElementById('error-' + fieldId);
    if (error) {
      error.textContent = message;
      error.hidden = false;
    }
  }

  function clearErrors(step) {
    $$('#step-' + step + ' [aria-invalid]').forEach(function (el) {
      el.removeAttribute('aria-invalid');
    });
    $$('#step-' + step + ' .field-error').forEach(function (el) {
      el.textContent = '';
      el.hidden = true;
    });
  }

  function focusFirstError(step) {
    var invalid = $('#step-' + step + ' [aria-invalid="true"]');
    if (invalid) {
      invalid.focus();
      return;
    }
    if (step === 1) {
      var firstCata = $('#cata-list input');
      if (firstCata) {
        firstCata.focus();
      }
    }
  }

  /* Validación ------------------------------------------------------------- */

  function validateStep(step) {
    clearErrors(step);

    if (step === 1) {
      if (!state.cataId) {
        showError('cata', 'Elige una cata para continuar.');
        return false;
      }
      return true;
    }

    if (step === 2) {
      var ok = true;
      var cata = currentCata();

      if (!state.agasajados.nombres.trim()) {
        showError('nombres', 'Escribe el nombre o nombres de los agasajados.');
        ok = false;
      }
      if (!cata || state.personas < cata.minPersonas) {
        showError('personas', 'El mínimo para esta cata es ' + (cata ? cata.minPersonas : 1) + ' personas.');
        ok = false;
      }
      if (state.agasajados.email && !isEmail(state.agasajados.email)) {
        showError('email-agasajado', 'Revisa el email del agasajado.');
        ok = false;
      }
      if (state.agasajados.telefono && !isPhone(state.agasajados.telefono)) {
        showError('telefono-agasajado', 'Revisa el teléfono del agasajado.');
        ok = false;
      }
      return ok;
    }

    if (step === 3) {
      var valid = true;

      if (!state.comprador.nombre.trim()) {
        showError('nombre-comprador', 'Escribe tu nombre.');
        valid = false;
      }
      if (!state.comprador.email.trim()) {
        showError('email-comprador', 'Escribe tu email para poder contactarte.');
        valid = false;
      } else if (!isEmail(state.comprador.email)) {
        showError('email-comprador', 'Revisa tu email.');
        valid = false;
      }
      if (state.comprador.telefono && !isPhone(state.comprador.telefono)) {
        showError('telefono-comprador', 'Revisa tu teléfono.');
        valid = false;
      }
      if (!state.acepta) {
        showError('acepta', 'Acepta las condiciones del bono para continuar.');
        valid = false;
      }
      return valid;
    }

    return true;
  }

  /* Navegación ------------------------------------------------------------- */

  function goTo(step, options) {
    options = options || {};
    step = Math.max(1, Math.min(5, step));
    if (step > 1 && step < 5 && !currentCata()) {
      step = 1;
    }
    state.step = step;

    els.steps.forEach(function (section) {
      section.hidden = parseInt(section.getAttribute('data-step'), 10) !== step;
    });

    if (step === 4) {
      renderSummary();
    }

    syncProgress();
    hideDraftNotice(step);

    if (!options.skipSave) {
      saveDraft();
    }

    var heading = document.getElementById('step-' + step + '-title');
    if (heading && !options.noFocus) {
      heading.focus({ preventScroll: true });
    }
    if (!options.noScroll) {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  function syncProgress() {
    els.progress.forEach(function (button) {
      var n = parseInt(button.getAttribute('data-goto'), 10);
      var active = n === state.step;
      var done = n < state.step || state.step === 5;

      button.classList.toggle('is-active', active);
      button.classList.toggle('is-done', done && !active);
      button.disabled = state.submitted || !done;

      if (active) {
        button.setAttribute('aria-current', 'step');
      } else {
        button.removeAttribute('aria-current');
      }
    });
  }

  function hideDraftNotice(step) {
    if (step > 1) {
      els.draftNotice.hidden = true;
    }
  }

  /* Catas ------------------------------------------------------------------ */

  function renderCatas() {
    els.cataList.innerHTML = DATA.catas.map(function (cata) {
      var items = cata.incluye.map(function (item) {
        return '<span class="cata-item">' + item + '</span>';
      }).join('');

      return (
        '<label class="cata-card" data-cata="' + cata.id + '" style="--cata-color: ' + cata.color + '">' +
          '<input class="cata-radio" type="radio" name="cata" value="' + cata.id + '">' +
          '<span class="cata-media" aria-hidden="true">' + cata.emoji + '</span>' +
          '<span class="cata-body">' +
            '<span class="cata-top">' +
              '<span class="cata-name">' + cata.nombre + '</span>' +
              '<span class="cata-price">' + formatPrice(cata.precio) + '<small> / persona</small></span>' +
            '</span>' +
            '<span class="cata-desc">' + cata.descripcion + '</span>' +
            '<span class="cata-includes">' + items + '</span>' +
            (cata.minPersonas > 1
              ? '<span class="badge">Mínimo ' + cata.minPersonas + ' personas</span>'
              : '') +
          '</span>' +
        '</label>'
      );
    }).join('');
  }

  function syncCataSelection() {
    $$('.cata-card').forEach(function (card) {
      card.classList.toggle('is-selected', card.getAttribute('data-cata') === state.cataId);
    });
  }

  function syncChosenCata() {
    var cata = currentCata();
    els.chosenCata.textContent = cata
      ? cata.nombre + ' · ' + formatPrice(cata.precio) + ' / persona'
      : 'Elige una cata';
    els.personasHint.textContent = cata && cata.minPersonas > 1
      ? 'Mínimo ' + cata.minPersonas + ' personas para esta cata.'
      : 'El precio se calcula por persona.';
    els.personas.min = cata ? cata.minPersonas : 1;
  }

  function setPersonas(value, options) {
    options = options || {};
    var cata = currentCata();
    var min = cata ? cata.minPersonas : 1;
    var n = parseInt(value, 10);

    if (isNaN(n)) {
      n = min;
    }
    state.personas = Math.min(MAX_PERSONAS, Math.max(min, n));
    els.personas.value = state.personas;

    syncTotals();
    if (!options.silent) {
      saveDraft();
    }
  }

  function syncTotals() {
    var cata = currentCata();
    if (!cata) {
      els.estimate.textContent = '';
      return;
    }
    els.estimate.textContent =
      'Total estimado: ' + state.personas + ' × ' + formatPrice(cata.precio) + ' = ' + formatPrice(totalEstimado());
  }

  /* Resumen ---------------------------------------------------------------- */

  function renderSummary() {
    var cata = currentCata();
    if (!cata) {
      return;
    }

    $('#summary-cata').textContent =
      cata.nombre + ' · ' + state.personas + ' ' + personasWord(state.personas) +
      ' · ' + formatPrice(cata.precio) + ' / persona';

    var agasajados = [state.agasajados.nombres.trim()];
    if (state.agasajados.email) {
      agasajados.push(state.agasajados.email.trim());
    }
    if (state.agasajados.telefono) {
      agasajados.push(state.agasajados.telefono.trim());
    }
    $('#summary-agasajados').textContent = agasajados.join(' · ');

    var comprador = [state.comprador.nombre.trim(), state.comprador.email.trim()];
    if (state.comprador.telefono) {
      comprador.push(state.comprador.telefono.trim());
    }
    $('#summary-comprador').textContent = comprador.join(' · ');

    var obsBlock = $('#summary-obs-block');
    if (state.observaciones.trim()) {
      obsBlock.hidden = false;
      $('#summary-observaciones').textContent = '"' + state.observaciones.trim() + '"';
    } else {
      obsBlock.hidden = true;
    }

    $('#summary-total').textContent =
      'Total estimado: ' + state.personas + ' × ' + formatPrice(cata.precio) + ' = ' + formatPrice(totalEstimado());
  }

  /* Mensaje y enlaces ------------------------------------------------------ */

  function buildMessage() {
    var cata = currentCata();
    var lines = [];

    lines.push('SOLICITUD DE ENOREGALO', '');
    lines.push('Cata: ' + cata.nombre);
    lines.push('Precio: ' + formatPrice(cata.precio) + ' / persona');
    lines.push('Personas: ' + state.personas);
    lines.push('Total estimado: ' + formatPrice(totalEstimado()));
    lines.push('', 'AGASAJADOS');
    lines.push('Nombres: ' + state.agasajados.nombres.trim());
    if (state.agasajados.email) {
      lines.push('Email: ' + state.agasajados.email.trim());
    }
    if (state.agasajados.telefono) {
      lines.push('Teléfono: ' + state.agasajados.telefono.trim());
    }
    lines.push('', 'QUIEN REGALA');
    lines.push('Nombre: ' + state.comprador.nombre.trim());
    lines.push('Email: ' + state.comprador.email.trim());
    if (state.comprador.telefono) {
      lines.push('Teléfono: ' + state.comprador.telefono.trim());
    }
    if (state.observaciones.trim()) {
      lines.push('', 'OBSERVACIONES', state.observaciones.trim());
    }
    lines.push(
      '',
      'He leído y acepto las condiciones del bono regalo.',
      'Entiendo que la solicitud no confirma la compra y que el pago se realiza fuera de la web.',
      '',
      'Enviado desde la web de Enodifusion.'
    );

    return {
      subject: 'Solicitud EnoRegalo · ' + cata.nombre + ' · ' + state.personas + ' ' + personasWord(state.personas),
      body: lines.join('\n')
    };
  }

  function mailtoUrl(subject, body) {
    return 'mailto:' + DATA.negocio.email +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  }

  function whatsappUrl(text) {
    var number = whatsappNumber();
    if (!number) {
      return '';
    }
    return 'https://wa.me/' + number + '?text=' + encodeURIComponent(text);
  }

  function syncCanalAvailability() {
    var whatsappInput = $('input[name="canal"][value="whatsapp"]');
    var emailInput = $('input[name="canal"][value="email"]');
    var available = !!whatsappNumber();

    whatsappInput.disabled = !available;
    $('#whatsapp-hint').hidden = available;

    if (!available && state.canal === 'whatsapp') {
      state.canal = 'email';
      emailInput.checked = true;
    }
  }

  /* Borrador --------------------------------------------------------------- */

  function hasContent() {
    return !!(
      state.cataId ||
      state.agasajados.nombres ||
      state.agasajados.email ||
      state.agasajados.telefono ||
      state.comprador.nombre ||
      state.comprador.email ||
      state.comprador.telefono ||
      state.observaciones ||
      state.acepta
    );
  }

  function saveDraft() {
    if (state.submitted) {
      return;
    }
    try {
      if (!hasContent()) {
        window.localStorage.removeItem(STORAGE_KEY);
        return;
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      /* localStorage puede estar desactivado: seguimos sin borrador. */
    }
  }

  function loadDraft() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      var draft = JSON.parse(raw);
      if (!draft || typeof draft !== 'object' || !draft.agasajados) {
        return null;
      }
      return draft;
    } catch (error) {
      return null;
    }
  }

  function clearDraft() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      /* nada que hacer */
    }
  }

  function restoreDraft() {
    var draft = loadDraft();
    if (!draft) {
      return false;
    }

    var fresh = createState();
    draftStep = Math.min(TOTAL_STEPS, Math.max(1, parseInt(draft.step, 10) || 1));
    state = {
      step: 1,
      cataId: draft.cataId || null,
      personas: parseInt(draft.personas, 10) || 1,
      agasajados: Object.assign(fresh.agasajados, draft.agasajados),
      comprador: Object.assign(fresh.comprador, draft.comprador),
      observaciones: draft.observaciones || '',
      acepta: !!draft.acepta,
      canal: draft.canal === 'whatsapp' ? 'whatsapp' : 'email',
      submitted: false
    };

    if (state.cataId && !currentCata()) {
      state.cataId = null;
    }
    if (!state.cataId) {
      draftStep = 1;
    }
    if (state.cataId) {
      state.personas = Math.max(currentCata().minPersonas, state.personas);
    }

    syncFormFromState();
    els.draftNotice.hidden = false;
    return true;
  }

  function syncFormFromState() {
    $$('input[name="cata"]').forEach(function (radio) {
      radio.checked = radio.value === state.cataId;
    });
    $('#nombres').value = state.agasajados.nombres;
    $('#email-agasajado').value = state.agasajados.email;
    $('#telefono-agasajado').value = state.agasajados.telefono;
    $('#nombre-comprador').value = state.comprador.nombre;
    $('#email-comprador').value = state.comprador.email;
    $('#telefono-comprador').value = state.comprador.telefono;
    $('#observaciones').value = state.observaciones;
    $('#acepta').checked = state.acepta;
    $$('input[name="canal"]').forEach(function (radio) {
      radio.checked = radio.value === state.canal;
    });

    setPersonas(state.personas, { silent: true });
    syncCataSelection();
    syncChosenCata();
    syncTotals();
    updateObsCount();
    els.next1.disabled = !state.cataId;
  }

  /* Confirmación ----------------------------------------------------------- */

  function openLink(url) {
    if (!url) {
      return;
    }
    if (state.canal === 'whatsapp') {
      var opened = window.open(url, '_blank');
      if (opened) {
        opened.opener = null;
      } else {
        window.location.href = url;
      }
    } else {
      window.location.href = url;
    }
  }

  function showConfirmation(url, message) {
    var isWhatsapp = state.canal === 'whatsapp';
    var retry = $('#confirm-retry');

    $('#confirm-text').textContent = isWhatsapp
      ? 'Hemos intentado abrir WhatsApp con el resumen. Si no se ha abierto, usa uno de los botones.'
      : 'Hemos intentado abrir tu aplicación de correo con el resumen. Si no se ha abierto, usa uno de los botones.';

    retry.textContent = isWhatsapp ? 'Abrir WhatsApp de nuevo' : 'Abrir el correo de nuevo';
    if (url) {
      retry.href = url;
      retry.hidden = false;
    } else {
      retry.hidden = true;
    }

    var gmail = $('#confirm-gmail');
    gmail.href = 'https://mail.google.com/mail/?view=cm&fs=1' +
      '&to=' + encodeURIComponent(DATA.negocio.email) +
      '&su=' + encodeURIComponent(message.subject) +
      '&body=' + encodeURIComponent(message.body);

    var whatsapp = $('#confirm-whatsapp');
    var waUrl = whatsappUrl('*' + message.subject + '*\n\n' + message.body);
    if (waUrl) {
      whatsapp.href = waUrl;
      whatsapp.hidden = false;
    } else {
      whatsapp.hidden = true;
    }

    $('#confirm-contact').textContent = 'También puedes escribir directamente a ' +
      DATA.negocio.email +
      (whatsappNumber() ? ' o al WhatsApp ' + displayPhone() : '') + '.';

    $('#confirm-message').textContent = 'Asunto: ' + message.subject + '\n\n' + message.body;
    $('#copy-feedback').textContent = '';
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        var ok = document.execCommand('copy');
        document.body.removeChild(area);
        if (ok) {
          resolve();
        } else {
          reject(new Error('No se pudo copiar'));
        }
      } catch (error) {
        document.body.removeChild(area);
        reject(error);
      }
    });
  }

  /* Reset ------------------------------------------------------------------ */

  function resetAll() {
    state = createState();
    draftStep = 1;
    els.form.reset();
    clearDraft();
    els.draftNotice.hidden = true;
    syncFormFromState();
    syncCanalAvailability();
    goTo(1, { noFocus: false });
  }

  function updateObsCount() {
    els.obsCount.textContent = state.observaciones.length + ' / 300';
  }

  /* Eventos ---------------------------------------------------------------- */

  function bindText(id, setter) {
    var input = document.getElementById(id);
    input.addEventListener('input', function () {
      setter(input.value);
      var error = document.getElementById('error-' + id);
      if (error) {
        error.hidden = true;
        error.textContent = '';
      }
      input.removeAttribute('aria-invalid');
      saveDraft();
    });
  }

  function bindEvents() {
    els.cataList.addEventListener('change', function (event) {
      if (event.target.name !== 'cata') {
        return;
      }
      state.cataId = event.target.value;
      var cata = currentCata();
      if (cata && state.personas < cata.minPersonas) {
        setPersonas(cata.minPersonas, { silent: true });
      }
      syncCataSelection();
      syncChosenCata();
      syncTotals();
      $('#error-cata').hidden = true;
      els.next1.disabled = false;
      saveDraft();
    });

    els.next1.addEventListener('click', function () {
      if (validateStep(1)) {
        goTo(2);
      } else {
        focusFirstError(1);
      }
    });
    $('#next-2').addEventListener('click', function () {
      if (validateStep(2)) {
        goTo(3);
      } else {
        focusFirstError(2);
      }
    });
    $('#next-3').addEventListener('click', function () {
      if (validateStep(3)) {
        goTo(4);
      } else {
        focusFirstError(3);
      }
    });

    $('#personas-menos').addEventListener('click', function () {
      setPersonas(state.personas - 1);
    });
    $('#personas-mas').addEventListener('click', function () {
      setPersonas(state.personas + 1);
    });
    els.personas.addEventListener('input', function () {
      var value = parseInt(els.personas.value, 10);
      if (!isNaN(value)) {
        setPersonas(value, { silent: true });
        saveDraft();
      }
    });
    els.personas.addEventListener('blur', function () {
      setPersonas(els.personas.value);
    });

    bindText('nombres', function (value) { state.agasajados.nombres = value; });
    bindText('email-agasajado', function (value) { state.agasajados.email = value; });
    bindText('telefono-agasajado', function (value) { state.agasajados.telefono = value; });
    bindText('nombre-comprador', function (value) { state.comprador.nombre = value; });
    bindText('email-comprador', function (value) { state.comprador.email = value; });
    bindText('telefono-comprador', function (value) { state.comprador.telefono = value; });
    bindText('observaciones', function (value) {
      state.observaciones = value;
      updateObsCount();
    });

    $('#acepta').addEventListener('change', function (event) {
      state.acepta = event.target.checked;
      var error = $('#error-acepta');
      error.hidden = true;
      error.textContent = '';
      event.target.removeAttribute('aria-invalid');
      saveDraft();
    });

    $$('input[name="canal"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        if (radio.checked) {
          state.canal = radio.value;
          saveDraft();
        }
      });
    });

    // Enter avanza de paso en lugar de enviar el formulario desde un campo.
    els.form.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' || state.step >= 4) {
        return;
      }
      var tag = event.target.tagName;
      if (tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A' || event.target.type === 'checkbox') {
        return;
      }
      event.preventDefault();
      var next = document.getElementById('next-' + state.step);
      if (next) {
        next.click();
      }
    });

    document.addEventListener('click', function (event) {
      var trigger = event.target.closest('[data-goto]');
      if (!trigger || state.submitted) {
        return;
      }
      var target = parseInt(trigger.getAttribute('data-goto'), 10);
      if (!isNaN(target) && target < state.step) {
        goTo(target);
      }
    });

    els.form.addEventListener('submit', function (event) {
      event.preventDefault();

      var firstInvalid = 0;
      [1, 2, 3].forEach(function (step) {
        if (!firstInvalid && !validateStep(step)) {
          firstInvalid = step;
        }
      });

      if (firstInvalid) {
        goTo(firstInvalid);
        focusFirstError(firstInvalid);
        return;
      }

      var message = buildMessage();
      var url = state.canal === 'whatsapp'
        ? whatsappUrl('*' + message.subject + '*\n\n' + message.body)
        : mailtoUrl(message.subject, message.body);

      if (state.canal === 'whatsapp' && !url) {
        state.canal = 'email';
        url = mailtoUrl(message.subject, message.body);
      }

      var honeypot = $('#empresa');
      var isSpam = !!(honeypot && honeypot.value);

      state.submitted = true;
      clearDraft();
      showConfirmation(isSpam ? '' : url, message);
      goTo(5);

      if (!isSpam) {
        openLink(url);
      }
    });

    $('#confirm-copy').addEventListener('click', function () {
      var feedback = $('#copy-feedback');
      copyText($('#confirm-message').textContent).then(function () {
        feedback.textContent = 'Mensaje copiado.';
      }).catch(function () {
        feedback.textContent = 'No se pudo copiar. Selecciona el texto desde "Ver el mensaje".';
      });
    });

    $('#draft-continue').addEventListener('click', function () {
      els.draftNotice.hidden = true;
      goTo(draftStep);
    });
    $('#draft-reset').addEventListener('click', resetAll);
    $('#start-over').addEventListener('click', resetAll);
  }

  /* Inicio ----------------------------------------------------------------- */

  function init() {
    renderCatas();
    bindEvents();
    restoreDraft();
    syncCanalAvailability();

    var footerEmail = $('#footer-email');
    footerEmail.textContent = DATA.negocio.email;
    footerEmail.href = 'mailto:' + DATA.negocio.email;

    var footerWhatsapp = $('#footer-whatsapp');
    if (whatsappNumber()) {
      footerWhatsapp.textContent = 'WhatsApp ' + displayPhone();
      footerWhatsapp.href = 'https://wa.me/' + whatsappNumber();
      footerWhatsapp.hidden = false;
    }

    goTo(state.step, { noFocus: true, noScroll: true, skipSave: true });
  }

  init();
})();
