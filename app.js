/* Smart Warehouse Manager - app.js
   Archivo central que declara las referencias del DOM, el estado global
   y las configuraciones compartidas entre los módulos. */

// -------------------------------------------
// Referencias del DOM
// -------------------------------------------
// Elementos de la interfaz que son necesarios en toda la aplicación.
const loginScreen = document.getElementById('loginScreen');
const dashboardScreen = document.getElementById('dashboardScreen');
const loader = document.getElementById('loader');
const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logoutBtn');
const userBadge = document.getElementById('userBadge');
const currentSectionTitle = document.getElementById('currentSectionTitle');
const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.section');
const productModal = document.getElementById('productModal');
const modalTitle = document.getElementById('modalTitle');
const closeModal = document.getElementById('closeModal');
const cancelModal = document.getElementById('cancelModal');
const addProductBtn = document.getElementById('addProductBtn');
const productForm = document.getElementById('productForm');
const inventoryTableBody = document.querySelector('#inventoryTable tbody');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const sortSelect = document.getElementById('sortSelect');
const toast = document.getElementById('toast');
const statProducts = document.getElementById('statProducts');
const statOccupancy = document.getElementById('statOccupancy');
const statDeliveries = document.getElementById('statDeliveries');
const statAlerts = document.getElementById('statAlerts');
const orderSummary = document.getElementById('orderSummary');
const warehouseGrid = document.getElementById('warehouseGrid');
const warehouseStats = document.getElementById('warehouseStats');
const categoryTree = document.getElementById('categoryTree');
const routeCanvas = document.getElementById('routeCanvas');
const routeLog = document.getElementById('routeLog');
const findRouteBtn = document.getElementById('findRouteBtn');
const sidebarToggle = document.getElementById('sidebarToggle');
const darkModeToggle = document.getElementById('darkModeToggle');
const sectionOverview = document.getElementById('section-overview');
const sectionInventory = document.getElementById('section-inventory');
const sectionWarehouse = document.getElementById('section-warehouse');
const sectionRoutes = document.getElementById('section-routes');
const sectionSettings = document.getElementById('section-settings');

// -------------------------------------------
// Estado global
// -------------------------------------------
// Variables que mantienen el estado activo de la app.
let inventory = [];
let selectedProductId = null;
let inactivityTimer = null;
let currentUser = null;

// Árbol de categorías para el panel jerárquico.
let categories = [
  { name: 'Electrónica', children: [
      { name: 'Laptops', children: [ { name: 'Gaming' }, { name: 'Oficina' } ] },
      { name: 'Smartphones' },
      { name: 'Accesorios' }
    ] }
];

// Matriz del almacén y datos del grafo para rutas.
const warehouseMatrix = Array.from({ length: 7 }, () => Array.from({ length: 10 }, () => ({ state: 'free' })));
const graphNodes = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const graphEdges = [
  ['A', 'B', 5], ['A', 'C', 8], ['B', 'D', 6], ['B', 'E', 3],
  ['C', 'D', 4], ['D', 'F', 5], ['E', 'F', 8], ['F', 'G', 4]
];
const graphPattern = {
  A: { x: 90, y: 96 },
  B: { x: 238, y: 100 },
  C: { x: 140, y: 210 },
  D: { x: 340, y: 218 },
  E: { x: 360, y: 80 },
  F: { x: 520, y: 170 },
  G: { x: 640, y: 90 }
};

// Mensajes estáticos de notificaciones.
const toastMessages = {
  add: 'Producto agregado con éxito',
  edit: 'Producto actualizado correctamente',
  delete: 'Producto eliminado del inventario',
  login: 'Sesión iniciada correctamente',
  logout: 'Cerrando sesión...',
  validation: 'Por favor completa todos los campos correctamente'
};

// -------------------------------------------
// Utilidades compartidas
// -------------------------------------------
// Mensajes emergentes para el usuario.
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

// Guarda la sesión en el almacenamiento local.
function saveSession(user) {
  localStorage.setItem('swmSession', JSON.stringify({ user, loginTime: Date.now() }));
  currentUser = user;
}

// Carga la sesión activa si existe.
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

// Limpia la sesión y el temporizador de inactividad.
function clearSession() {
  localStorage.removeItem('swmSession');
  currentUser = null;
  clearInactivityTimer();
}

// Detiene el temporizador de inactividad.
function clearInactivityTimer() {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
    inactivityTimer = null;
  }
}

// Reinicia el temporizador de cierre por inactividad.
function resetInactivityTimer() {
  clearInactivityTimer();
  inactivityTimer = setTimeout(() => {
    showToast('Sesión cerrada por inactividad');
    performLogout();
  }, 60000);
}

// Cierra sesión y regresa al login.
function performLogout() {
  clearSession();
  dashboardScreen.classList.remove('screen--active');
  loginScreen.classList.add('screen--active');
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPassword').value = '';
}

// Persistencia del inventario en localStorage.
function saveInventory() {
  localStorage.setItem('swmInventory', JSON.stringify(inventory));
}

// Carga inicial del inventario o datos de ejemplo.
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

// Convierte números a formato monetario local.
function formatCurrency(value) {
  return `$ ${value.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Devuelve el estado textual del stock.
function computeStockStatus(stock) {
  if (stock === 0) return 'Out of Stock';
  if (stock < 20) return 'Low Stock';
  return 'In Stock';
}

// Función de ordenamiento utilizada para la tabla de inventario.
function quickSort(arr, key) {
  if (arr.length <= 1) return arr;
  const pivot = arr[Math.floor(arr.length / 2)][key];
  const left = [];
  const right = [];
  const equal = [];
  for (const item of arr) {
    if (item[key] < pivot) left.push(item);
    else if (item[key] > pivot) right.push(item);
    else equal.push(item);
  }
  return quickSort(left, key).concat(equal, quickSort(right, key));
}


function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

function saveSession(user) {
  localStorage.setItem('swmSession', JSON.stringify({ user, loginTime: Date.now() }));
  currentUser = user;
}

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

function clearSession() {
  localStorage.removeItem('swmSession');
  currentUser = null;
  clearInactivityTimer();
}

function clearInactivityTimer() {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
    inactivityTimer = null;
  }
}

function resetInactivityTimer() {
  clearInactivityTimer();
  inactivityTimer = setTimeout(() => {
    showToast('Sesión cerrada por inactividad');
    performLogout();
  }, 60000);
}

function performLogout() {
  clearSession();
  dashboardScreen.classList.remove('screen--active');
  loginScreen.classList.add('screen--active');
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPassword').value = '';
}


function saveInventory() {
  localStorage.setItem('swmInventory', JSON.stringify(inventory));
}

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

function formatCurrency(value) {
  return `$ ${value.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function computeStockStatus(stock) {
  if (stock === 0) return 'Out of Stock';
  if (stock < 20) return 'Low Stock';
  return 'In Stock';
}

function quickSort(arr, key) {
  if (arr.length <= 1) return arr;
  const pivot = arr[Math.floor(arr.length / 2)][key];
  const left = [];
  const right = [];
  const equal = [];
  for (const item of arr) {
    if (item[key] < pivot) left.push(item);
    else if (item[key] > pivot) right.push(item);
    else equal.push(item);
  }
  return quickSort(left, key).concat(equal, quickSort(right, key));
}

function renderInventoryTable() {
  const query = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;
  let filtered = inventory.filter(item => {
    const inside = [item.name, item.category, item.location].some(field => field.toLowerCase().includes(query));
    const statusMatch = status === 'all' || item.status === status;
    return inside && statusMatch;
  });
  const sortKey = sortSelect.value;
  filtered = quickSort(filtered, sortKey);

  inventoryTableBody.innerHTML = filtered.map(item => `
    <tr>
      <td>${item.id}</td>
      <td>${item.name}</td>
      <td>${item.category}</td>
      <td>${item.stock}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>${item.location}</td>
      <td><span class="status-pill" data-state="${item.status}">${item.status}</span></td>
      <td class="action-btns">
        <button class="btn-edit" data-id="${item.id}">Editar</button>
        <button class="btn-delete" data-id="${item.id}">Eliminar</button>
      </td>
    </tr>
  `).join('');
}

function renderDashboard() {
  statProducts.textContent = inventory.length;
  const occupiedCount = warehouseMatrix.flat().filter(cell => cell.state === 'occupied').length;
  const totalCells = warehouseMatrix.length * warehouseMatrix[0].length;
  const occupancy = Math.round((occupiedCount / totalCells) * 100);
  statOccupancy.textContent = `${occupancy}%`;
  statDeliveries.textContent = Math.max(2, Math.floor(inventory.length / 3));
  statAlerts.textContent = Math.max(1, Math.floor(inventory.filter(item => item.status !== 'In Stock').length / 2));

  orderSummary.innerHTML = inventory.slice(0, 5).map(item => `
    <li>
      <span>${item.name}</span>
      <strong>${item.stock} uds</strong>
    </li>
  `).join('');
}

function renderWarehouseGrid() {
  warehouseGrid.innerHTML = '';
  warehouseMatrix.forEach((row, rowIndex) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'grid-row';
    row.forEach((cell, columnIndex) => {
      const cellEl = document.createElement('div');
      cellEl.className = 'grid-cell';
      cellEl.dataset.state = cell.state;
      cellEl.textContent = `${String.fromCharCode(65 + rowIndex)}${columnIndex + 1}`;
      rowEl.appendChild(cellEl);
    });
    warehouseGrid.appendChild(rowEl);
  });
  updateWarehouseStats();
}

function updateWarehouseStats() {
  const total = warehouseMatrix.length * warehouseMatrix[0].length;
  const occupied = warehouseMatrix.flat().filter(cell => cell.state === 'occupied').length;
  const free = warehouseMatrix.flat().filter(cell => cell.state === 'free').length;
  const reserved = warehouseMatrix.flat().filter(cell => cell.state === 'reserved').length;
  warehouseStats.innerHTML = `
    <div><span>Ocupado</span><strong>${occupied}</strong></div>
    <div><span>Disponible</span><strong>${free}</strong></div>
    <div><span>Reservado</span><strong>${reserved}</strong></div>
    <div><span>Total</span><strong>${total}</strong></div>
  `;
}

function renderCategoryTree() {
  categoryTree.innerHTML = '';
  function buildNodes(nodes, parent) {
    nodes.forEach(node => {
      const entry = document.createElement('li');
      entry.className = 'category-node';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.innerHTML = `<span>${node.name}</span><strong>${node.children ? '+' : ''}</strong>`;
      toggle.addEventListener('click', () => {
        if (!node.children) return;
        entry.classList.toggle('expanded');
        toggle.querySelector('strong').textContent = entry.classList.contains('expanded') ? '−' : '+';
      });
      entry.appendChild(toggle);
      if (node.children) {
        const childList = document.createElement('ul');
        buildNodes(node.children, childList);
        entry.appendChild(childList);
      }
      parent.appendChild(entry);
    });
  }
  buildNodes(categories, categoryTree);
}

function renderRouteGraph(path = []) {
  routeCanvas.innerHTML = '';
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 760 400');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');

  graphEdges.forEach(edge => {
    const [source, target, dist] = edge;
    const src = graphPattern[source];
    const dst = graphPattern[target];
    const line = document.createElementNS(svgNS, 'line');
    line.setAttribute('x1', src.x);
    line.setAttribute('y1', src.y);
    line.setAttribute('x2', dst.x);
    line.setAttribute('y2', dst.y);
    line.setAttribute('stroke', 'rgba(255,255,255,0.12)');
    line.setAttribute('stroke-width', '3');
    svg.appendChild(line);
    const label = document.createElementNS(svgNS, 'text');
    label.setAttribute('x', (src.x + dst.x) / 2);
    label.setAttribute('y', (src.y + dst.y) / 2 - 12);
    label.setAttribute('fill', '#8fcfff');
    label.setAttribute('font-size', '14');
    label.setAttribute('text-anchor', 'middle');
    label.textContent = dist + 'm';
    svg.appendChild(label);
  });

  path.forEach((node, idx) => {
    if (idx === path.length - 1) return;
    const next = path[idx + 1];
    const src = graphPattern[node];
    const dst = graphPattern[next];
    const route = document.createElementNS(svgNS, 'line');
    route.setAttribute('x1', src.x);
    route.setAttribute('y1', src.y);
    route.setAttribute('x2', dst.x);
    route.setAttribute('y2', dst.y);
    route.setAttribute('stroke', '#58d1ff');
    route.setAttribute('stroke-width', '6');
    route.setAttribute('stroke-linecap', 'round');
    route.setAttribute('opacity', '0.85');
    svg.appendChild(route);
  });

  graphNodes.forEach(node => {
    const point = graphPattern[node];
    const circle = document.createElementNS(svgNS, 'circle');
    circle.setAttribute('cx', point.x);
    circle.setAttribute('cy', point.y);
    circle.setAttribute('r', '24');
    circle.setAttribute('fill', path.includes(node) ? '#1c8cff' : '#10203b');
    circle.setAttribute('stroke', path.includes(node) ? '#9ae2ff' : 'rgba(255,255,255,0.16)');
    circle.setAttribute('stroke-width', '4');
    svg.appendChild(circle);
    const label = document.createElementNS(svgNS, 'text');
    label.setAttribute('x', point.x);
    label.setAttribute('y', point.y + 6);
    label.setAttribute('fill', '#fff');
    label.setAttribute('font-size', '16');
    label.setAttribute('text-anchor', 'middle');
    label.textContent = node;
    svg.appendChild(label);
  });
  routeCanvas.appendChild(svg);
}

function computeShortestPath(start, end) {
  const distances = {};
  const prev = {};
  const queue = new Set(graphNodes);
  graphNodes.forEach(node => distances[node] = Infinity);
  distances[start] = 0;

  while (queue.size) {
    let minNode = null;
    queue.forEach(node => {
      if (minNode === null || distances[node] < distances[minNode]) minNode = node;
    });
    if (minNode === null) break;
    queue.delete(minNode);

    const adjacent = graphEdges.filter(edge => edge[0] === minNode || edge[1] === minNode);
    adjacent.forEach(edge => {
      const neighbor = edge[0] === minNode ? edge[1] : edge[0];
      if (!queue.has(neighbor)) return;
      const alt = distances[minNode] + edge[2];
      if (alt < distances[neighbor]) {
        distances[neighbor] = alt;
        prev[neighbor] = minNode;
      }
    });
  }

  const path = [];
  let current = end;
  while (current) {
    path.unshift(current);
    current = prev[current];
  }
  return path;
}

function renderRouteLog(path) {
  const detail = path.map((node, index) => {
    const next = path[index + 1];
    if (!next) return `Nodo ${node}`;
    const edge = graphEdges.find(edge => (edge[0] === node && edge[1] === next) || (edge[0] === next && edge[1] === node));
    return `Nodo ${node} → ${next} (${edge ? edge[2] + 'm' : 'n/a'})`;
  });
  routeLog.innerHTML = detail.map(line => `<li>${line}</li>`).join('');
}

function buildAdjacencyMatrix() {
  const matrix = {};
  graphNodes.forEach(node => {
    matrix[node] = {};
    graphNodes.forEach(target => {
      matrix[node][target] = 0;
    });
  });
  graphEdges.forEach(edge => {
    const [src, dst, dist] = edge;
    matrix[src][dst] = dist;
    matrix[dst][src] = dist;
  });
  return matrix;
}

function renderAdjacencyMatrix() {
  const adjacencyMatrix = document.getElementById('adjacencyMatrix');
  const matrix = buildAdjacencyMatrix();
  let html = '<table class="adjacency-matrix"><thead><tr><th>De/A</th>';
  graphNodes.forEach(node => html += `<th>${node}</th>`);
  html += '</tr></thead><tbody>';
  graphNodes.forEach(src => {
    html += `<tr><th>${src}</th>`;
    graphNodes.forEach(dst => {
      const val = matrix[src][dst];
      const hasConnection = val > 0;
      html += `<td data-connected="${hasConnection}">${hasConnection ? val : '-'}</td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table>';
  adjacencyMatrix.innerHTML = html;
}

function handleFindRoute() {
  const start = document.getElementById('routeStart').value;
  const end = document.getElementById('routeEnd').value;
  if (start === end) {
    showToast('Elige nodos diferentes para la ruta');
    return;
  }
  const path = computeShortestPath(start, end);
  renderRouteGraph(path);
  renderRouteLog(path);
}

function openProductModal(editMode = false, product = null) {
  productModal.classList.add('active');
  modalTitle.textContent = editMode ? 'Editar producto' : 'Agregar producto';
  document.getElementById('productName').value = product ? product.name : '';
  document.getElementById('productCategory').value = product ? product.category : '';
  document.getElementById('productStock').value = product ? product.stock : 0;
  document.getElementById('productPrice').value = product ? product.price : 0;
  document.getElementById('productLocation').value = product ? product.location : '';
  document.getElementById('productStatus').value = product ? product.status : 'In Stock';
  selectedProductId = product ? product.id : null;
}

function closeProductModal() {
  productModal.classList.remove('active');
  productForm.reset();
  selectedProductId = null;
}

function handleFormSubmit(event) {
  event.preventDefault();
  const name = document.getElementById('productName').value.trim();
  const category = document.getElementById('productCategory').value.trim();
  const stock = Number(document.getElementById('productStock').value);
  const price = Number(document.getElementById('productPrice').value);
  const location = document.getElementById('productLocation').value.trim();
  const status = document.getElementById('productStatus').value;

  if (!name || !category || stock < 0 || price < 0 || !location) {
    showToast(toastMessages.validation);
    return;
  }

  if (selectedProductId) {
    const index = inventory.findIndex(item => item.id === selectedProductId);
    if (index !== -1) {
      inventory[index] = {
        id: selectedProductId, name, category, stock, price, location, status
      };
      showToast(toastMessages.edit);
    }
  } else {
    const newId = inventory.reduce((max, item) => Math.max(max, item.id), 100) + 1;
    inventory.push({
      id: newId, name, category, stock, price, location, status
    });
    showToast(toastMessages.add);
    assignWarehouseSpace();
  }
  saveInventory();
  renderInventoryTable();
  renderDashboard();
  closeProductModal();
}

function assignWarehouseSpace() {
  const freeCell = warehouseMatrix.flat().find(cell => cell.state === 'free');
  if (!freeCell) return;
  freeCell.state = 'occupied';
  renderWarehouseGrid();
}

function handleTableClick(event) {
  const editBtn = event.target.closest('.btn-edit');
  const deleteBtn = event.target.closest('.btn-delete');
  if (editBtn) {
    const id = Number(editBtn.dataset.id);
    const product = inventory.find(item => item.id === id);
    openProductModal(true, product);
  }
  if (deleteBtn) {
    const id = Number(deleteBtn.dataset.id);
    inventory = inventory.filter(item => item.id !== id);
    saveInventory();
    showToast(toastMessages.delete);
    renderInventoryTable();
    renderDashboard();
  }
}

function handleNavigation(event) {
  const button = event.target.closest('.nav-item');
  if (!button) return;
  navItems.forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  const sectionName = button.dataset.section;
  currentSectionTitle.textContent = button.textContent;
  sections.forEach(section => section.classList.remove('active'));
  if (sectionName === 'overview') sectionOverview.classList.add('active');
  if (sectionName === 'inventory') sectionInventory.classList.add('active');
  if (sectionName === 'warehouse') sectionWarehouse.classList.add('active');
  if (sectionName === 'routes') sectionRoutes.classList.add('active');
  if (sectionName === 'settings') sectionSettings.classList.add('active');
}

function handleLogin(event) {
  event.preventDefault();
  const user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPassword').value;
  if (user.toLowerCase() === 'admin@swm.com' && pass === 'Warehouse123') {
    saveSession(user);
    resetInactivityTimer();
    loginScreen.classList.remove('screen--active');
    dashboardScreen.classList.add('screen--active');
    userBadge.textContent = user;
    showToast(toastMessages.login);
  } else {
    showToast('Credenciales incorrectas. Intenta de nuevo.');
  }
}

function initSidebarToggle() {
  sidebarToggle.addEventListener('click', () => {
    document.querySelector('.sidebar').classList.toggle('collapsed');
  });
}

function initDarkMode() {
  let dark = localStorage.getItem('swmDarkMode') === 'true';
  const applyMode = () => {
    document.body.classList.toggle('dark-mode', dark);
    darkModeToggle.textContent = dark ? 'Light Mode' : 'Dark Mode';
    localStorage.setItem('swmDarkMode', dark);
  };
  darkModeToggle.addEventListener('click', () => {
    dark = !dark;
    applyMode();
  });
  applyMode();
}

function animateGraph() {
  renderRouteGraph();
  const path = computeShortestPath('A', 'G');
  setTimeout(() => {
    renderRouteGraph(path);
    renderRouteLog(path);
  }, 280);
}

function initRouteDisplay() {
  animateGraph();
  renderAdjacencyMatrix();
}

function setupWarehouseSlots() {
  const occupiedCount = inventory.slice(0, 18).length;
  warehouseMatrix.flat().forEach((cell, index) => {
    if (index < occupiedCount) cell.state = 'occupied';
    else cell.state = 'free';
  });
  renderWarehouseGrid();
}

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

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => loader.style.opacity = '0', 1500);
  setTimeout(() => loader.remove(), 1900);
  initApp();
});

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

initSidebarToggle();
initDarkMode();

/* Smooth scroll and custom keyboard styling */
if ('scrollBehavior' in document.documentElement.style) {
  document.documentElement.style.scrollBehavior = 'smooth';
}

