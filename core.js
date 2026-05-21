/* Smart Warehouse Manager - core.js
   Algoritmos principales, lógica de negocio y CRUD de inventario.
   Este archivo es responsable de las operaciones de datos y rutas. */

// -------------------------------------------
// Ordenamiento y estado lógico
// -------------------------------------------

// quickSort: algoritmo de ordenamiento usando recursión para mantener
// la tabla ordenada por stock, precio o ID.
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

// computeStockStatus: determina el texto de estado del producto según su stock.
function computeStockStatus(stock) {
  if (stock === 0) return 'Out of Stock';
  if (stock < 20) return 'Low Stock';
  return 'In Stock';
}

// -------------------------------------------
// Lógica de grafo / rutas
// -------------------------------------------

// buildAdjacencyMatrix: genera una matriz de adyacencia para mostrar
// las conexiones directas entre nodos del grafo.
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

// computeShortestPath: implementación iterativa del algoritmo de Dijkstra.
// Calcula la ruta más corta de inicio a destino sobre el grafo definido.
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

// -------------------------------------------
// Manejo de rutas y eventos relacionados
// -------------------------------------------

// handleFindRoute: obtiene inicio/destino de los selectores y calcula
// la ruta más corta para actualizar la visualización.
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

// -------------------------------------------
// CRUD de inventario
// -------------------------------------------

// handleFormSubmit: procesa el formulario de producto, valida y guarda o
// actualiza el inventario.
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

// assignWarehouseSpace: simula la asignación automática del primer espacio libre.
function assignWarehouseSpace() {
  const freeCell = warehouseMatrix.flat().find(cell => cell.state === 'free');
  if (!freeCell) return;
  freeCell.state = 'occupied';
  renderWarehouseGrid();
}

// handleTableClick: escucha acciones de editar y eliminar en la tabla.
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

// -------------------------------------------
// Navegación y login
// -------------------------------------------

// handleNavigation: controla la navegación entre secciones del dashboard.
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

// handleLogin: valida credenciales de acceso y activa el dashboard.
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
