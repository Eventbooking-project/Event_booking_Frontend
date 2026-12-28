/**
 * Login and registration forms (login.html, register.html).
 * Validates in the browser first, then shows any server-side field errors under the right input.
 */
(function () {
  'use strict';

  UI.onReady(() => {
    const form = document.querySelector('form[data-auth]');
    if (!form) return;

    const mode = form.dataset.auth; // "login" | "register"
    const redirect = UI.safeRedirect(UI.param('redirect'));
    const alertBox = document.getElementById('form-alert');
    const submitBtn = form.querySelector('button[type="submit"]');

    // Already logged in? No need to be here.
    if (Auth.isLoggedIn()) {
      location.replace(redirect || (Auth.isAdmin() ? 'admin.html' : 'events.html'));
      return;
    }

    // Keep the redirect when switching between login and register.
    const switchLink = document.getElementById('switch-link');
    if (switchLink && redirect) switchLink.href += `?redirect=${encodeURIComponent(redirect)}`;

    if (mode === 'login' && UI.param('expired')) showAlert('Your session expired. Please log in again.', 'info');

    function showAlert(message, kind = 'error') {
      alertBox.className = `alert alert-${kind}`;
      alertBox.textContent = message;
      alertBox.hidden = false;
    }

    function setFieldError(name, message) {
      const field = form.querySelector(`[data-field="${name}"]`);
      if (!field) return;
      field.classList.toggle('error', Boolean(message));
      field.querySelector('.field-error').textContent = message || '';
      const input = field.querySelector('input');
      if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }

    function clearErrors() {
      alertBox.hidden = true;
      form.querySelectorAll('[data-field]').forEach((f) => setFieldError(f.dataset.field, ''));
    }

    // Clear a field's error as soon as the person starts fixing it.
    form.addEventListener('input', (e) => {
      const field = e.target.closest('[data-field]');
      if (field) setFieldError(field.dataset.field, '');
    });

    // Show / hide password buttons.
    form.querySelectorAll('.toggle-pass').forEach((btn) => {
      const input = btn.parentElement.querySelector('input');
      btn.innerHTML = UI.icon('eye', 18);
      btn.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = UI.icon(show ? 'eyeOff' : 'eye', 18);
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });
    });

    function validate(values) {
      const errors = {};
      if (mode === 'register' && values.name.trim().length < 2) errors.name = 'Please enter your name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) errors.email = 'Please enter a valid email address.';
      if (mode === 'login') {
        if (!values.password) errors.password = 'Please enter your password.';
      } else {
        if (values.password.length < 8) errors.password = 'Password must be at least 8 characters.';
        else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) errors.password = 'Include at least one letter and one number.';
        if (values.confirm !== values.password) errors.confirm = 'Passwords do not match.';
      }
      return errors;
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors();

      const data = Object.fromEntries(new FormData(form).entries());
      const values = { name: data.name || '', email: data.email || '', password: data.password || '', confirm: data.confirm || '' };

      const errors = validate(values);
      if (Object.keys(errors).length) {
        Object.entries(errors).forEach(([k, msg]) => setFieldError(k, msg));
        const first = form.querySelector('.field.error input');
        if (first) first.focus();
        return;
      }

      submitBtn.classList.add('loading');
      try {
        const body = mode === 'login'
          ? { email: values.email, password: values.password }
          : { name: values.name, email: values.email, password: values.password };
        const res = await (mode === 'login' ? API.auth.login(body) : API.auth.register(body));
        Auth.save(res.data.token, res.data.user);
        location.href = redirect || (res.data.user.role === 'admin' ? 'admin.html' : 'events.html');
      } catch (err) {
        submitBtn.classList.remove('loading');
        if (err.errors) Object.entries(err.errors).forEach(([k, msg]) => setFieldError(k, msg));
        if (!err.errors || err.status === 401) showAlert(err.message);
      }
    });
  });
})();
