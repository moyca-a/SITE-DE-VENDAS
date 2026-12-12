(() => {
  const accountToggle = document.getElementById('account-toggle');
  const accountMenu = document.getElementById('account-menu');
  const authModal = document.getElementById('auth-modal');
  const logoutModal = document.getElementById('logout-modal');
  const authFeedback = document.getElementById('auth-feedback');
  const authTitle = document.getElementById('auth-title');
  const authIntro = document.getElementById('auth-intro');
  const authSubmit = document.getElementById('auth-submit');
  const authPassword = document.getElementById('auth-password');
  const authForm = document.getElementById('email-auth-form');
  const signedOutOptions = document.getElementById('signed-out-options');
  const signedInOptions = document.getElementById('signed-in-options');
  const signedUserEmail = document.getElementById('signed-user-email');
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const searchForm = document.getElementById('product-search');
  const searchToggle = document.getElementById('search-toggle');
  const searchInput = document.getElementById('search-input');
  let authMode = 'login';
  let currentUser = null;

  function closeAccountMenu() {
    accountMenu.hidden = true;
    accountToggle.setAttribute('aria-expanded', 'false');
  }
  function openAuth(mode) {
    authMode = mode;
    updateAuthMode();
    closeAccountMenu();
    authModal.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('auth-email').focus();
  }
  function closeModal(modal) {
    modal.hidden = true;
    if (authModal.hidden && logoutModal.hidden) document.body.style.overflow = '';
  }
  function updateAuthMode() {
    const signup = authMode === 'signup';
    document.querySelectorAll('[data-auth-tab]').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.authTab === authMode);
    });
    authTitle.textContent = signup ? 'Crie sua conta.' : 'Bem-vindo(a).';
    authIntro.textContent = signup ? 'Cadastre-se para acompanhar suas compras.' : 'Entre para acessar sua conta.';
    authSubmit.textContent = signup ? 'Criar conta com e-mail' : 'Entrar com e-mail';
    authPassword.autocomplete = signup ? 'new-password' : 'current-password';
    authFeedback.textContent = 'A conexão com o Supabase será configurada na próxima etapa.';
  }
  function updateAccountState(user) {
    currentUser = user || null;
    const signedIn = Boolean(currentUser);
    signedOutOptions.hidden = signedIn;
    signedInOptions.hidden = !signedIn;
    signedUserEmail.textContent = currentUser?.email || '';
    accountToggle.classList.toggle('is-signed-in', signedIn);
  }

  function openSearch() {
    searchForm.classList.add('is-open');
    searchToggle.setAttribute('aria-expanded', 'true');
    searchToggle.setAttribute('aria-label', 'Fechar pesquisa');
    searchInput.tabIndex = 0;
    document.getElementById('search-submit').tabIndex = 0;
    window.setTimeout(() => searchInput.focus(), 170);
  }
  function closeSearch() {
    if (!searchForm.classList.contains('is-open')) return;
    searchForm.classList.remove('is-open');
    searchToggle.setAttribute('aria-expanded', 'false');
    searchToggle.setAttribute('aria-label', 'Abrir pesquisa');
    searchInput.tabIndex = -1;
    document.getElementById('search-submit').tabIndex = -1;
    searchToggle.focus({ preventScroll: true });
  }
  searchToggle.addEventListener('click', () => {
    if (searchForm.classList.contains('is-open')) {
      closeSearch();
    } else {
      openSearch();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (searchForm.classList.contains('is-open') && !searchForm.contains(event.target)) {
      closeSearch();
    }
  });
  searchInput.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      searchInput.value = '';
      closeSearch();
    }
  });
  searchInput.addEventListener('blur', () => {
    // O clique no botão Buscar deve continuar funcionando.
    window.setTimeout(() => {
      if (searchForm.classList.contains('is-open') &&
          !searchForm.contains(document.activeElement)) closeSearch();
    }, 120);
  });

  accountToggle.addEventListener('click', () => {
    const willOpen = accountMenu.hidden;
    accountMenu.hidden = !willOpen;
    accountToggle.setAttribute('aria-expanded', String(willOpen));
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.account-wrap')) closeAccountMenu();
  });
  document.querySelectorAll('[data-auth-open]').forEach(button => {
    button.addEventListener('click', () => openAuth(button.dataset.authOpen));
  });
  document.querySelectorAll('[data-auth-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      authMode = tab.dataset.authTab;
      updateAuthMode();
    });
  });
  document.querySelectorAll('[data-modal-close]').forEach(button => {
    button.addEventListener('click', () => closeModal(authModal));
  });
  authModal.addEventListener('click', event => {
    if (event.target === authModal) closeModal(authModal);
  });
  document.getElementById('google-auth').addEventListener('click', () => {
    authFeedback.textContent = 'O acesso com Google ficará disponível depois de conectar e configurar o provedor Google no Supabase.';
  });
  authForm.addEventListener('submit', event => {
    event.preventDefault();
    authFeedback.textContent = 'A tela está preparada. Na próxima etapa vamos conectar este formulário ao Supabase para ativar o cadastro e o login.';
  });

  document.getElementById('logout-open').addEventListener('click', () => {
    closeAccountMenu();
    logoutModal.hidden = false;
    document.body.style.overflow = 'hidden';
  });
  document.querySelectorAll('[data-logout-cancel]').forEach(button => {
    button.addEventListener('click', () => closeModal(logoutModal));
  });
  logoutModal.addEventListener('click', event => {
    if (event.target === logoutModal) closeModal(logoutModal);
  });
  document.getElementById('logout-confirm').addEventListener('click', async () => {
    // O signOut real será ligado ao Supabase na próxima etapa.
    if (window.auraBellaSupabase?.auth) {
      const { error } = await window.auraBellaSupabase.auth.signOut();
      if (error) {
        authFeedback.textContent = error.message;
        return;
      }
    }
    updateAccountState(null);
    closeModal(logoutModal);
  });

  mobileMenuToggle.addEventListener('click', () => {
    const open = mobileNav.hidden;
    mobileNav.hidden = !open;
    mobileMenuToggle.setAttribute('aria-expanded', String(open));
    mobileMenuToggle.textContent = open ? '×' : '☰';
  });
  mobileNav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    mobileNav.hidden = true;
    mobileMenuToggle.setAttribute('aria-expanded', 'false');
    mobileMenuToggle.textContent = '☰';
  }));

  document.querySelectorAll('.favorite').forEach(button => {
    button.addEventListener('click', () => {
      const active = button.classList.toggle('is-favorite');
      button.textContent = active ? '♥' : '♡';
      button.setAttribute('aria-label', active ? 'Remover dos favoritos' : 'Adicionar aos favoritos');
    });
  });
  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    const term = searchInput.value.trim().toLocaleLowerCase('pt-BR');
    let visible = 0;
    document.querySelectorAll('.product-card').forEach(card => {
      const match = !term || card.innerText.toLocaleLowerCase('pt-BR').includes(term) || card.dataset.productName.toLocaleLowerCase('pt-BR').includes(term);
      card.hidden = !match;
      if (match) visible++;
    });
    document.getElementById('empty-search').hidden = visible > 0;
  });

  // Ponto de integração para a próxima etapa com Supabase Auth.
  window.setAuraBellaUser = updateAccountState;
  window.auraBellaAuthMode = () => authMode;
  updateAccountState(null);
})();
