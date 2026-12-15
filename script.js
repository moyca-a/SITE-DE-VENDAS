(() => {
  // Configuração pública do Supabase. Nunca coloque aqui service_role ou secret.
  const SUPABASE_URL = 'https://tynuvrdhmjayyprjaafa.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_SaQ14_wysZTcDHkcgk5nXA_6MWKLSZk';

  const intro = document.getElementById('store-intro');
  const accountToggle = document.getElementById('account-toggle');
  const accountPage = document.getElementById('account-page');
  const storeMain = document.querySelector('body > .page-shell main');
  const storeFooter = document.querySelector('.store-footer');
  const authPanel = document.getElementById('account-auth-panel');
  const dashboard = document.getElementById('account-dashboard');
  const authFeedback = document.getElementById('auth-feedback');
  const authTitle = document.getElementById('auth-title');
  const authIntro = document.getElementById('auth-intro');
  const authSubmit = document.getElementById('auth-submit');
  const authPassword = document.getElementById('auth-password');
  const authForm = document.getElementById('email-auth-form');
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const searchForm = document.getElementById('product-search');
  const searchToggle = document.getElementById('search-toggle');
  const searchInput = document.getElementById('search-input');
  const searchSubmit = document.getElementById('search-submit');
  let authMode = 'login';
  let currentUser = null;
  let supabaseClient = null;

  // Inicializa o cliente somente depois que a biblioteca Supabase carregar.
  if (window.supabase?.createClient) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    window.auraBellaSupabase = supabaseClient;
  } else {
    console.error('A biblioteca do Supabase não carregou. Confira sua conexão com a internet.');
  }

  function closeMobileMenu() {
    if (!mobileNav || !mobileMenuToggle) return;
    mobileNav.hidden = true;
    mobileMenuToggle.setAttribute('aria-expanded', 'false');
    mobileMenuToggle.setAttribute('aria-label', 'Abrir menu');
    mobileMenuToggle.textContent = '☰';
  }

  function showStore() {
    accountPage.hidden = true;
    storeMain.hidden = false;
    storeFooter.hidden = false;
    document.body.classList.remove('account-view');
    closeMobileMenu();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    updateFloatingControls();
  }

  function showAccount() {
    accountPage.hidden = false;
    storeMain.hidden = true;
    storeFooter.hidden = true;
    document.body.classList.add('account-view');
    closeMobileMenu();
    window.scrollTo({ top: 0, behavior: 'instant' });
    renderAccount();
  }

  function renderAccount() {
    const signedIn = Boolean(currentUser);
    authPanel.hidden = signedIn;
    dashboard.hidden = !signedIn;
    if (signedIn) {
      document.getElementById('dashboard-email').textContent = currentUser.email || '';
    } else {
      document.getElementById('auth-email').focus({ preventScroll: true });
    }
  }

  function updateAuthMode() {
    const signup = authMode === 'signup';
    document.querySelectorAll('[data-auth-tab]').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.authTab === authMode);
    });
    authTitle.textContent = signup ? 'Crie sua conta.' : 'Bem-vindo(a).';
    authIntro.textContent = signup
      ? 'Cadastre-se para acompanhar suas compras.'
      : 'Entre para acessar sua conta.';
    authSubmit.textContent = signup ? 'Criar conta com e-mail' : 'Entrar com e-mail';
    authPassword.autocomplete = signup ? 'new-password' : 'current-password';
    authFeedback.textContent = '';
  }

  function updateAccountState(user) {
    currentUser = user || null;
    accountToggle.classList.toggle('is-signed-in', Boolean(currentUser));
    if (!accountPage.hidden) renderAccount();
  }

  function openSearch() {
    searchForm.classList.add('is-open');
    searchToggle.setAttribute('aria-expanded', 'true');
    searchToggle.setAttribute('aria-label', 'Fechar pesquisa');
    searchInput.tabIndex = 0;
    searchSubmit.tabIndex = 0;
    window.setTimeout(() => searchInput.focus(), 170);
  }

  function closeSearch() {
    if (!searchForm.classList.contains('is-open')) return;
    searchForm.classList.remove('is-open');
    searchToggle.setAttribute('aria-expanded', 'false');
    searchToggle.setAttribute('aria-label', 'Abrir pesquisa');
    searchInput.tabIndex = -1;
    searchSubmit.tabIndex = -1;
    searchToggle.focus({ preventScroll: true });
  }

  searchToggle.addEventListener('click', () => {
    if (searchForm.classList.contains('is-open')) closeSearch();
    else openSearch();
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
    window.setTimeout(() => {
      if (searchForm.classList.contains('is-open') &&
          !searchForm.contains(document.activeElement)) closeSearch();
    }, 120);
  });

  // A lupa e o menu passam a acompanhar a tela durante a rolagem.
  function updateFloatingControls() {
    if (!searchForm || accountPage.hidden) return;
    const floating = window.scrollY > 70;
    searchForm.classList.toggle('is-floating', floating);
    if (mobileMenuToggle) mobileMenuToggle.classList.toggle('is-floating', floating);
  }
  window.addEventListener('scroll', updateFloatingControls, { passive: true });
  window.addEventListener('resize', updateFloatingControls);

  accountToggle.addEventListener('click', showAccount);
  document.querySelectorAll('[data-store-home], #back-to-store').forEach(link =>
    link.addEventListener('click', event => {
      event.preventDefault();
      showStore();
    })
  );

  document.querySelectorAll('[data-auth-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      authMode = tab.dataset.authTab;
      updateAuthMode();
    });
  });

  function setAuthFeedback(message, isError = false) {
    authFeedback.textContent = message;
    authFeedback.classList.toggle('is-error', isError);
  }

  function getRedirectUrl() {
    // Preserva o caminho do site (inclusive GitHub Pages) após o retorno do Google.
    return window.location.origin + window.location.pathname;
  }

  document.getElementById('google-auth').addEventListener('click', async () => {
    if (!supabaseClient) {
      setAuthFeedback('Não foi possível carregar a conexão com o Supabase. Atualize a página e tente novamente.', true);
      return;
    }
    setAuthFeedback('Abrindo o acesso com Google...');
    const { error } = await supabaseClient.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: getRedirectUrl() }
    });
    if (error) setAuthFeedback('Erro ao iniciar o Google: ' + error.message, true);
  });

  authForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!supabaseClient) {
      setAuthFeedback('Não foi possível carregar a conexão com o Supabase. Atualize a página e tente novamente.', true);
      return;
    }

    const email = document.getElementById('auth-email').value.trim();
    const password = authPassword.value;
    const submitButton = authSubmit;
    submitButton.disabled = true;
    setAuthFeedback(authMode === 'signup' ? 'Criando sua conta...' : 'Verificando seus dados...');

    try {
      if (authMode === 'signup') {
        const { data, error } = await supabaseClient.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: getRedirectUrl() }
        });
        if (error) throw error;
        if (data.session) {
          setAuthFeedback('Conta criada! Você já está conectado.');
        } else {
          setAuthFeedback('Cadastro iniciado! Confira seu e-mail para confirmar a conta antes de entrar.');
        }
      } else {
        const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setAuthFeedback('Login realizado com sucesso!');
      }
    } catch (error) {
      setAuthFeedback(error.message || 'Não foi possível concluir a autenticação.', true);
    } finally {
      submitButton.disabled = false;
    }
  });

  document.getElementById('logout-confirm').addEventListener('click', async () => {
    if (supabaseClient) {
      const { error } = await supabaseClient.auth.signOut();
      if (error) {
        document.getElementById('dashboard-feedback').textContent = error.message;
        return;
      }
    }
    updateAccountState(null);
    authMode = 'login';
    updateAuthMode();
    showAccount();
  });

  if (supabaseClient) {
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      updateAccountState(session?.user || null);
    });
    supabaseClient.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Não foi possível recuperar a sessão:', error.message);
      updateAccountState(data?.session?.user || null);
    });
  }

  document.querySelectorAll('[data-account-section]').forEach(button => {
    button.addEventListener('click', () => {
      const labels = {
        history: 'O histórico de compras aparecerá aqui quando os pedidos estiverem conectados.',
        products: 'Seus produtos aparecerão aqui quando o catálogo da conta estiver configurado.',
        settings: 'As configurações da conta estarão disponíveis nesta área.'
      };
      document.getElementById('dashboard-feedback').textContent = labels[button.dataset.accountSection];
    });
  });

  if (mobileMenuToggle && mobileNav) {
    mobileMenuToggle.addEventListener('click', () => {
      const open = mobileNav.hidden;
      mobileNav.hidden = !open;
      mobileMenuToggle.setAttribute('aria-expanded', String(open));
      mobileMenuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      mobileMenuToggle.textContent = open ? '×' : '☰';
    });

    document.addEventListener('pointerdown', event => {
      if (!mobileNav.hidden && !mobileNav.contains(event.target) && !mobileMenuToggle.contains(event.target)) {
        closeMobileMenu();
      }
    });
  }

  document.querySelectorAll('[data-menu-section]').forEach(button => {
    button.addEventListener('click', () => {
      const section = button.dataset.menuSection;
      closeMobileMenu();
      showAccount();
      const feedback = document.getElementById('dashboard-feedback');
      const messages = {
        purchases: 'Aqui ficará a área para acompanhar suas compras.',
        history: 'Aqui ficará o histórico completo dos seus pedidos.',
        settings: 'Aqui ficarão as configurações e os dados da sua conta.'
      };
      if (currentUser) feedback.textContent = messages[section];
      else authFeedback.textContent = 'Entre na sua conta para acessar esta área.';
    });
  });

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
      const match = !term ||
        card.innerText.toLocaleLowerCase('pt-BR').includes(term) ||
        card.dataset.productName.toLocaleLowerCase('pt-BR').includes(term);
      card.hidden = !match;
      if (match) visible++;
    });
    document.getElementById('empty-search').hidden = visible > 0;
  });

  window.setAuraBellaUser = updateAccountState;
  window.auraBellaAuthMode = () => authMode;
  updateAccountState(null);
  updateFloatingControls();

  // Intro isolada: aparece sobre a loja e nunca altera o tamanho do conteúdo.
  if (intro) {
    let introFinished = false;
    const removeIntro = () => {
      if (introFinished) return;
      introFinished = true;
      intro.remove();
    };
    const finishIntro = () => {
      if (introFinished || intro.classList.contains('is-leaving')) return;
      intro.classList.add('is-leaving');
      window.setTimeout(removeIntro, 750);
    };

    intro.addEventListener('animationend', event => {
      if (event.target === intro && event.animationName === 'auraIntroCurtain') {
        removeIntro();
      }
    });

    // Não depende do evento load: imagens externas ou fontes lentas não
    // podem deixar a abertura presa sobre a página.
    window.setTimeout(finishIntro, 1450);
    // Segurança extra caso alguma animação seja interrompida pelo navegador.
    window.setTimeout(removeIntro, 3200);
  }
})();