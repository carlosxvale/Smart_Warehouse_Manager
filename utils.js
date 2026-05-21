/* Smart Warehouse Manager - utils.js
   Funciones auxiliares de soporte, carga inicial, persistencia en localStorage
   y configuración de eventos globales. */

// -------------------------------------------
// Conversión y persistencia
// -------------------------------------------

// formatCurrency: formatea valores numéricos a estilo monetario local.
function formatCurrency(value) {
  return `$ ${value.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// saveSession: registra la sesión del usuario en localStorage.
function saveSession(user) {
  localStorage.setItem('swmSession', JSON.stringify({ user, loginTime: Date.now() }));
  currentUser = user;
}

// loadSession: intenta restaurar una sesión guardada.
function loadSession() {
  const stored = localStorage.getItem('swmSession');
  if (stored) {
    try {
      const session = JSON.parse(stored);
      currentUser = session.user;
      return true;
    } catch (e) {
      return false;
    }
  }
  return false;
}

// clearSession: limpia la sesión y detiene el temporizador de inactividad.
function clearSession() {
  localStorage.removeItem('swmSession');
  currentUser = null;
  clearInactivityTimer();
}

// clearInactivityTimer: detiene el temporizador si existe.
function clearInactivityTimer() {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
    inactivityTimer = null;
  }
}

// resetInactivityTimer: reinicia el contador de 1 minuto de inactividad.
function resetInactivityTimer() {
  clearInactivityTimer();
  inactivityTimer = setTimeout(() => {
    showToast('Sesión cerrada por inactividad');
    performLogout();
  }, 60000);
}

// performLogout: cierra sesión y regresa al login.
function performLogout() {
  clearSession();
  dashboardScreen.classList.remove('screen--active');
  loginScreen.classList.add('screen--active');
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPassword').value = '';
}

// -------------------------------------------
// Inventario y datos iniciales
// -------------------------------------------

// saveInventory: guarda el arreglo de inventario.
function saveInventory() {
  localStorage.setItem('swmInventory', JSON.stringify(inventory));
}

// loadInventory: carga inventario de localStorage o datos de ejemplo.
function loadInventory() {
  const stored = localStorage.getItem('swmInventory');
  if (stored) {
    inventory = JSON.parse(stored);
  } else {
    inventory = [
      { id: 101, name: 'Laptop Titan X', category: 'Laptops/Gaming', stock: 42, price: 2499.99, location: 'B4-01', status: 'In Stock' },
      { id: 102, name: 'Smartphone Nova', category: 'Smartphones', stock: 18, price: 999.99, location: 'A1-06', status: 'Low Stock' },
      { id: 103, name: 'Teclado Pro', category: 'Accesorios', stock: 123, price: 79.99, location: 'C3-09', status: 'In Stock' },
      { id: 104, name: 'Notebook Office', category: 'Laptops/Oficina', stock: 5, price: 1399.99, location: 'D2-05', status: 'Low Stock' },
      { id: 105, name: 'Cámara Sensor', category: 'Electrónica', stock: 0, price: 549.50, location: 'E1-02', status: 'Out of Stock' }
    ];
    saveInventory();
  }
}

// setupWarehouseSlots: inicializa el estado visual del almacén.
function setupWarehouseSlots() {
  const occupiedCount = inventory.slice(0, 18).length;
  warehouseMatrix.flat().forEach((cell, index) => {
    if (index < occupiedCount) cell.state = 'occupied';
    else cell.state = 'free';
  });
  renderWarehouseGrid();
}

// animateGraph: muestra la ruta inicial predeterminada en el panel de rutas.
function animateGraph() {
  renderRouteGraph();
  const path = computeShortestPath('A', 'G');
  setTimeout(() => {
    renderRouteGraph(path);
    renderRouteLog(path);
  }, 280);
}

// initRouteDisplay: inicializa la visualización de rutas y la matriz de adyacencia.
function initRouteDisplay() {
  animateGraph();
  renderAdjacencyMatrix();
}

// initApp: inicializa todos los datos, carga la sesión y muestra el dashboard.
function initApp() {
  loadInventory();
  renderInventoryTable();
  renderDashboard();
  renderCategoryTree();
  setupWarehouseSlots();
  initRouteDisplay();
  
  if (loadSession()) {
    userBadge.textContent = currentUser;
    loginScreen.classList.remove('screen--active');
    dashboardScreen.classList.add('screen--active');
    resetInactivityTimer();
    showToast('Sesión restaurada correctamente');
  } else {
    showToast('Datos cargados en el dashboard');
  }
}

// setupEventListeners: registra todos los eventos de interacción del usuario.
function setupEventListeners() {
  loginForm.addEventListener('submit', handleLogin);
  logoutBtn.addEventListener('click', () => {
    showToast(toastMessages.logout);
    setTimeout(() => {
      performLogout();
    }, 700);
  });
  addProductBtn.addEventListener('click', () => openProductModal(false));
  closeModal.addEventListener('click', closeProductModal);
  cancelModal.addEventListener('click', closeProductModal);
  productForm.addEventListener('submit', handleFormSubmit);
  inventoryTableBody.addEventListener('click', handleTableClick);
  searchInput.addEventListener('input', renderInventoryTable);
  statusFilter.addEventListener('change', renderInventoryTable);
  sortSelect.addEventListener('change', renderInventoryTable);
  findRouteBtn.addEventListener('click', handleFindRoute);
  navItems.forEach(item => item.addEventListener('click', handleNavigation));

  // Resetear timer de inactividad en eventos del usuario
  document.addEventListener('mousemove', resetInactivityTimer);
  document.addEventListener('keypress', resetInactivityTimer);
  document.addEventListener('click', resetInactivityTimer);
}

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => loader.style.opacity = '0', 1500);
  setTimeout(() => loader.remove(), 1900);
  initApp();
  setupEventListeners();
  initSidebarToggle();
  initDarkMode();
});

/* Smooth scroll and custom keyboard styling */
if ('scrollBehavior' in document.documentElement.style) {
  document.documentElement.style.scrollBehavior = 'smooth';
}
