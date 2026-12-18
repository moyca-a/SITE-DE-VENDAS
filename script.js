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
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const searchForm = document.getElementById('product-search');
  const searchToggle = document.getElementById('search-toggle');
  const searchInput = document.getElementById('search-input');
  const searchSubmit = document.getElementById('search-submit');
  let currentUser = null;
  let supabaseClient = null;
  let editingImageUrl = '';
  const SETTINGS_KEY = 'auraBellaSettings';
  const defaultSettings = { theme: 'light', fontScale: 1, notifications: false, reduceMotion: false };
  let settings = { ...defaultSettings };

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


  function readSettings() {
    try { settings = { ...defaultSettings, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; }
    catch { settings = { ...defaultSettings }; }
    applySettings();
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    applySettings();
  }

  function applySettings() {
    document.body.dataset.theme = settings.theme;
    document.documentElement.dataset.savedTheme = settings.theme;
    if (intro) intro.style.backgroundColor = settings.theme === 'dark' ? '#111111' : '#fffefa';
    document.documentElement.style.setProperty('--font-scale', String(settings.fontScale));
    document.body.classList.toggle('reduce-motion', Boolean(settings.reduceMotion));
    const themeToggle = document.getElementById('theme-toggle');
    const motionToggle = document.getElementById('motion-toggle');
    const fontLabel = document.getElementById('font-size-label');
    if (themeToggle) themeToggle.checked = settings.theme === 'dark';
    if (motionToggle) motionToggle.checked = Boolean(settings.reduceMotion);
    if (fontLabel) fontLabel.textContent = settings.fontScale === 1 ? 'Padrão' : `${Math.round(settings.fontScale * 100)}%`;
    const notificationStatus = document.getElementById('notification-status');
    const notificationButton = document.getElementById('notification-toggle');
    if (notificationStatus && notificationButton) {
      const permission = ('Notification' in window) ? Notification.permission : 'unsupported';
      notificationStatus.textContent = permission === 'granted' ? 'Permissão concedida neste navegador.' :
        permission === 'denied' ? 'Bloqueadas nas permissões do navegador.' :
        permission === 'unsupported' ? 'Este navegador não oferece suporte.' : 'Ainda não foi solicitada permissão.';
      notificationButton.textContent = permission === 'granted' ? 'Ativadas' : 'Ativar';
      notificationButton.disabled = permission === 'granted' || permission === 'unsupported' || permission === 'denied';
    }
  }

  function showDashboardSection(section) {
    document.querySelectorAll('.account-subpanel').forEach(panel => panel.hidden = true);
    document.querySelectorAll('.account-options').forEach(el => el.hidden = section !== 'home');
    document.getElementById('dashboard-feedback').hidden = section !== 'home';
    if (section === 'settings') {
      document.getElementById('settings-panel').hidden = false;
      applySettings();
    } else if (section === 'admin') {
      document.getElementById('admin-panel').hidden = false;
      loadAdminProducts();
    } else if (section === 'history' || section === 'products') {
      document.getElementById('dashboard-feedback').hidden = false;
      document.getElementById('dashboard-feedback').textContent = section === 'history'
        ? 'O histórico de compras será exibido aqui quando o sistema de pedidos estiver conectado.'
        : 'Os produtos salvos e favoritos aparecerão aqui quando essa função estiver conectada.';
    }
  }

  function isAdmin(user = currentUser) {
    return user?.app_metadata?.role === 'admin';
  }

  function money(value) {
    return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  async function loadCatalog() {
    if (!supabaseClient) return;
    const { data, error } = await supabaseClient.from('products')
      .select('id,name,description,price,category,image_url,stock,featured,active')
      .eq('active', true).order('created_at', { ascending: false });
    if (error) { console.warn('Catálogo ainda não configurado:', error.message); return; }
    const grid = document.getElementById('product-grid');
    if (!data?.length) {
      grid.innerHTML = '<p class="catalog-empty">Em breve, novidades na Aura Bella.</p>';
      return;
    }
    grid.innerHTML = data.map(product => `
      <article class="product-card" data-product-name="${escapeHtml(product.name)}">
        <div class="product-visual catalog-visual">
          ${product.featured ? '<span class="product-tag">DESTAQUE</span>' : ''}
          ${product.image_url ? `<img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}" loading="lazy">` : '<div class="placeholder-art"><span class="art-icon">✧</span><small>IMAGEM DO PRODUTO</small></div>'}
        </div>
        <div class="product-info">
          <p class="product-category">${escapeHtml(product.category || 'AURA BELLA')}</p>
          <h3>${escapeHtml(product.name)}</h3>
          <p class="product-description">${escapeHtml(product.description || '')}</p>
          <p class="price">${money(product.price)}</p>
          <p class="stock-note">${Number(product.stock) > 0 ? 'Disponível' : 'Consulte disponibilidade'}</p>
          <a class="product-button" href="#compras">Ver produto</a>
        </div>
      </article>`).join('');
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }

  function adminMessage(message, error = false) {
    const el = document.getElementById('admin-feedback');
    el.textContent = message;
    el.classList.toggle('is-error', error);
  }

  function resetAdminForm() {
    document.getElementById('product-admin-form').reset();
    document.getElementById('admin-product-id').value = '';
    document.getElementById('admin-product-stock').value = 0;
    editingImageUrl = '';
    document.getElementById('admin-cancel-edit').hidden = true;
    document.getElementById('admin-save-product').textContent = 'Salvar produto';
  }

  async function loadAdminProducts() {
    if (!isAdmin() || !supabaseClient) return;
    const list = document.getElementById('admin-products-list');
    list.textContent = 'Carregando produtos...';
    const { data, error } = await supabaseClient.from('products')
      .select('id,name,price,stock,active,image_url,description,category,featured')
      .order('created_at', { ascending: false });
    if (error) { list.textContent = 'Não foi possível carregar. Confira a configuração do banco de dados.'; adminMessage(error.message, true); return; }
    if (!data?.length) { list.innerHTML = '<p>Nenhum produto cadastrado ainda.</p>'; return; }
    list.innerHTML = data.map(p => `<article class="admin-product-row">
      ${p.image_url ? `<img src="${escapeHtml(p.image_url)}" alt="">` : '<div class="admin-product-placeholder">✧</div>'}
      <div class="admin-product-copy"><strong>${escapeHtml(p.name)}</strong><small>${money(p.price)} · Estoque: ${Number(p.stock)} · ${p.active ? 'Ativo' : 'Oculto'}</small></div>
      <button type="button" data-edit-product="${p.id}">Editar</button>
      <button type="button" data-delete-product="${p.id}" class="danger-text">Excluir</button>
    </article>`).join('');
    list.querySelectorAll('[data-edit-product]').forEach(button => button.addEventListener('click', () => {
      const p = data.find(item => item.id === button.dataset.editProduct);
      if (!p) return;
      document.getElementById('admin-product-id').value = p.id;
      document.getElementById('admin-product-name').value = p.name || '';
      document.getElementById('admin-product-description').value = p.description || '';
      document.getElementById('admin-product-price').value = p.price || '';
      document.getElementById('admin-product-stock').value = p.stock ?? 0;
      document.getElementById('admin-product-category').value = p.category || '';
      document.getElementById('admin-product-featured').checked = Boolean(p.featured);
      editingImageUrl = p.image_url || '';
      document.getElementById('admin-cancel-edit').hidden = false;
      document.getElementById('admin-save-product').textContent = 'Salvar alterações';
      document.getElementById('product-admin-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    list.querySelectorAll('[data-delete-product]').forEach(button => button.addEventListener('click', async () => {
      if (!window.confirm('Excluir este produto da loja?')) return;
      const { error } = await supabaseClient.from('products').delete().eq('id', button.dataset.deleteProduct);
      if (error) adminMessage(error.message, true);
      else { adminMessage('Produto excluído.'); await loadAdminProducts(); await loadCatalog(); }
    }));
  }

  async function saveAdminProduct(event) {
    event.preventDefault();
    if (!isAdmin() || !supabaseClient) return adminMessage('Acesso administrativo não autorizado.', true);
    const saveButton = document.getElementById('admin-save-product');
    saveButton.disabled = true;
    adminMessage('Salvando produto...');
    try {
      const file = document.getElementById('admin-product-image').files[0];
      let imageUrl = editingImageUrl;
      if (file) {
        if (!file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.');
        if (file.size > 5 * 1024 * 1024) throw new Error('A imagem deve ter até 5 MB.');
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
        const filePath = `${currentUser.id}/${Date.now()}-${safeName}`;
        const { error: uploadError } = await supabaseClient.storage.from('products').upload(filePath, file, { upsert: true });
        if (uploadError) throw uploadError;
        const { data: publicData } = supabaseClient.storage.from('products').getPublicUrl(filePath);
        imageUrl = publicData.publicUrl;
      }
      const id = document.getElementById('admin-product-id').value;
      const product = {
        name: document.getElementById('admin-product-name').value.trim(),
        description: document.getElementById('admin-product-description').value.trim(),
        price: Number(document.getElementById('admin-product-price').value),
        stock: Number(document.getElementById('admin-product-stock').value),
        category: document.getElementById('admin-product-category').value.trim(),
        featured: document.getElementById('admin-product-featured').checked,
        image_url: imageUrl || null,
        active: true
      };
      const result = id
        ? await supabaseClient.from('products').update(product).eq('id', id)
        : await supabaseClient.from('products').insert(product);
      if (result.error) throw result.error;
      adminMessage(id ? 'Produto atualizado com sucesso!' : 'Produto cadastrado com sucesso!');
      resetAdminForm();
      await loadAdminProducts();
      await loadCatalog();
    } catch (error) {
      adminMessage(error.message || 'Não foi possível salvar o produto.', true);
    } finally { saveButton.disabled = false; }
  }

  function renderAccount() {
    const signedIn = Boolean(currentUser);
    authPanel.hidden = signedIn;
    dashboard.hidden = !signedIn;
    if (signedIn) {
      document.getElementById('dashboard-email').textContent = currentUser.email || '';
      document.getElementById('admin-entry').hidden = !isAdmin();
      showDashboardSection('home');
    }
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


  document.getElementById('logout-confirm').addEventListener('click', async () => {
    if (supabaseClient) {
      const { error } = await supabaseClient.auth.signOut();
      if (error) {
        document.getElementById('dashboard-feedback').textContent = error.message;
        return;
      }
    }
    updateAccountState(null);
    showAccount();
  });

  if (supabaseClient) {
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      updateAccountState(session?.user || null);
    });
    supabaseClient.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Não foi possível recuperar a sessão:', error.message);
      updateAccountState(data?.session?.user || null);
      loadCatalog();
    });
  }

  document.querySelectorAll('[data-account-section]').forEach(button => {
    button.addEventListener('click', () => {
      const section = button.dataset.accountSection;
      if (section === 'admin' && !isAdmin()) return;
      showDashboardSection(section);
    });
  });
  document.querySelectorAll('[data-dashboard-back]').forEach(button => button.addEventListener('click', () => showDashboardSection('home')));

  document.getElementById('theme-toggle').addEventListener('change', event => {
    settings.theme = event.target.checked ? 'dark' : 'light'; saveSettings();
  });
  document.getElementById('motion-toggle').addEventListener('change', event => {
    settings.reduceMotion = event.target.checked; saveSettings();
  });
  document.getElementById('font-increase').addEventListener('click', () => {
    settings.fontScale = Math.min(1.25, Math.round((settings.fontScale + 0.05) * 100) / 100); saveSettings();
  });
  document.getElementById('font-decrease').addEventListener('click', () => {
    settings.fontScale = Math.max(0.85, Math.round((settings.fontScale - 0.05) * 100) / 100); saveSettings();
  });
  document.getElementById('font-reset').addEventListener('click', () => { settings.fontScale = 1; saveSettings(); });
  document.getElementById('settings-reset').addEventListener('click', () => {
    settings = { ...defaultSettings }; saveSettings();
    document.getElementById('settings-feedback').textContent = 'Configurações restauradas.';
  });
  document.getElementById('notification-toggle').addEventListener('click', async () => {
    const feedback = document.getElementById('settings-feedback');
    if (!('Notification' in window)) { feedback.textContent = 'Este navegador não oferece notificações.'; return; }
    if (Notification.permission === 'denied') { feedback.textContent = 'A permissão foi bloqueada. Altere nas configurações do navegador.'; return; }
    const permission = await Notification.requestPermission();
    settings.notifications = permission === 'granted'; saveSettings();
    feedback.textContent = permission === 'granted'
      ? 'Permissão ativada neste navegador. Avisos automáticos com o site fechado exigem configuração adicional de push.'
      : 'A permissão não foi concedida.';
  });
  document.getElementById('product-admin-form').addEventListener('submit', saveAdminProduct);
  document.getElementById('admin-cancel-edit').addEventListener('click', resetAdminForm);
  document.getElementById('admin-refresh').addEventListener('click', loadAdminProducts);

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
      if (currentUser) {
        showDashboardSection(section === 'settings' ? 'settings' : section === 'history' ? 'history' : 'products');
      } else authFeedback.textContent = 'Entre na sua conta para acessar esta área.';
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
  readSettings();
  updateAccountState(null);
  loadCatalog();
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