(function () {
  'use strict';

  UI.onReady(() => {
    const form = document.getElementById('contact-form');
    if (!form) return;
    const submit = document.getElementById('contact-submit');
    const success = document.getElementById('contact-success');
    const alertBox = document.getElementById('contact-alert');
    const setFeedback = (element, message) => {
      if (!element) return;
      const messageElement = element.querySelector('.feedback-message');
      if (messageElement) messageElement.textContent = message;
      element.hidden = false;
    };
    const params = new URLSearchParams(location.search);
    if (params.get('subject') === 'newsletter' && form.elements.subject) {
      form.elements.subject.value = 'Newsletter signup';
    }

    const setError = (name, message) => {
      const field = form.querySelector(`[data-field="${name}"]`);
      if (!field) return;
      field.classList.toggle('error', Boolean(message));
      const fieldError = field.querySelector('.field-error');
      if (fieldError) fieldError.textContent = message || '';
    };

    form.addEventListener('input', (event) => {
      const field = event.target.closest('[data-field]');
      if (field) setError(field.dataset.field, '');
      alertBox.hidden = true;
      success.hidden = true;
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      success.hidden = true;
      alertBox.hidden = true;
      form.querySelectorAll('[data-field]').forEach((field) => setError(field.dataset.field, ''));

      const formData = new FormData(form);
      // Some browsers and form-fill tools incorrectly populate hidden fields.
      formData.set('contact_check', '');
      const body = Object.fromEntries(formData.entries());
      body.name = String(body.name || '').trim();
      body.email = String(body.email || '').trim();
      body.subject = String(body.subject || '').trim();
      body.message = String(body.message || '').trim();
      const errors = {};
      if (body.name.length < 2) errors.name = 'Please enter your name.';
      if (!form.elements.email.validity.valid) errors.email = 'Please enter a valid email address.';
      if (!body.subject) errors.subject = 'Please choose a subject.';
      if (body.message.length < 10) errors.message = 'Please write at least 10 characters.';
      Object.entries(errors).forEach(([name, message]) => setError(name, message));
      if (Object.keys(errors).length) {
        form.querySelector('.field.error input, .field.error select, .field.error textarea').focus();
        return;
      }

      submit.disabled = true;
      submit.classList.add('loading');
      form.setAttribute('aria-busy', 'true');
      try {
        await API.contact.create(body);
        form.reset();
        setFeedback(success, 'Your message has been sent successfully! Our Help Centre team will get back to you soon.');
      } catch (err) {
        const fieldErrors = err.errors || {};
        Object.entries(fieldErrors)
          .filter(([name]) => name !== 'website')
          .forEach(([name, message]) => setError(name, message));
        const message = fieldErrors.website
          ? 'Your browser filled the hidden verification field. Refresh the page and try again.'
          : err.message;
        setFeedback(alertBox, message);
      } finally {
        submit.disabled = false;
        submit.classList.remove('loading');
        form.removeAttribute('aria-busy');
      }
    });
  });
})();
