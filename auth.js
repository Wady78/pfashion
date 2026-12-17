/* ============================================================
   pfashion — Auth Page Logic (signup.html)
   Handles tab switching, sign-up, and log-in via Supabase Auth.
   ============================================================ */

import { supabase } from './supabase-config.js';
import { initThemeToggle } from './app.js';

/* ------------------------------------------------------------
   1. DOM REFERENCES
   ------------------------------------------------------------ */
const tabSignup = document.getElementById('tabSignup');
const tabLogin = document.getElementById('tabLogin');
const signupForm = document.getElementById('signupForm');
const loginForm = document.getElementById('loginForm');
const authMessage = document.getElementById('authMessage');
const authSwitch = document.getElementById('authSwitch');

/* ------------------------------------------------------------
   2. TAB SWITCHING
   ------------------------------------------------------------ */
function showTab(mode) {
  const isSignup = mode === 'signup';

  tabSignup.classList.toggle('active', isSignup);
  tabLogin.classList.toggle('active', !isSignup);

  signupForm.classList.toggle('hidden', !isSignup);
  loginForm.classList.toggle('hidden', isSignup);

  authSwitch.innerHTML = isSignup
    ? `Already have an account? <a id="switchToLogin">Log in</a>`
    : `New to pfashion? <a id="switchToSignup">Create an account</a>`;

  document
    .getElementById(isSignup ? 'switchToLogin' : 'switchToSignup')
    ?.addEventListener('click', () => showTab(isSignup ? 'login' : 'signup'));

  clearMessage();
}

tabSignup.addEventListener('click', () => showTab('signup'));
tabLogin.addEventListener('click', () => showTab('login'));

/* ------------------------------------------------------------
   3. MESSAGE HELPERS
   ------------------------------------------------------------ */
function showError(text) {
  authMessage.innerHTML = `<div class="auth-error">${text}</div>`;
}

function showSuccess(text) {
  authMessage.innerHTML = `<div class="auth-success">${text}</div>`;
}

function clearMessage() {
  authMessage.innerHTML = '';
}

/* ------------------------------------------------------------
   4. SIGN-UP HANDLER
   ------------------------------------------------------------ */
signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearMessage();

  const fullName = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const phone = document.getElementById('signupPhone').value.trim();
  const address = document.getElementById('signupAddress').value.trim();
  const password = document.getElementById('signupPassword').value;

  // Normalise phone to 09XXXXXXXXX (strip spaces)
  const normalisedPhone = phone.replace(/\s+/g, '');

  if (!/^09\d{9}$/.test(normalisedPhone)) {
    showError('Please enter a valid Philippine mobile number (e.g. 09171234567).');
    return;
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        phone: normalisedPhone,
        address,
      },
    },
  });

  if (error) {
    showError(error.message);
    return;
  }

  // If email confirmation is disabled in Supabase, user is signed in immediately.
  if (data?.user) {
    showSuccess('Account created! Redirecting you to the shop…');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1200);
  } else {
    showSuccess('Please check your email to confirm your account.');
  }
});

/* ------------------------------------------------------------
   5. LOG-IN HANDLER
   ------------------------------------------------------------ */
loginForm.addEventListener('submit', async (e) => {
    
  e.preventDefault();
  clearMessage();

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    showError(error.message);
    return;
  }

  showSuccess('Welcome back! Redirecting you to the shop…');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 900);
});
[document.getElementById('loginEmail'), document.getElementById('loginPassword')].forEach((input) => {
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      loginForm.requestSubmit();
    }
  });
});

/* ------------------------------------------------------------
   6. INITIALISE
   ------------------------------------------------------------ */
showTab('signup');
initThemeToggle();