/* Smart Warehouse Manager - ui.js
   Gestión de UI, renderizado de componentes y estilos visuales */

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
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

function renderRouteLog(path) {
  const detail = path.map((node, index) => {
    const next = path[index + 1];
    if (!next) return `Nodo ${node}`;
    const edge = graphEdges.find(edge => (edge[0] === node && edge[1] === next) || (edge[0] === next && edge[1] === node));
    return `Nodo ${node} → ${next} (${edge ? edge[2] + 'm' : 'n/a'})`;
  });
  routeLog.innerHTML = detail.map(line => `<li>${line}</li>`).join('');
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
