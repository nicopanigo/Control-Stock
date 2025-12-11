// js/stock.js
let productos = [];
const stockContainer = document.getElementById("lista-stock");
const filtroCategoria = document.getElementById("filtroCategoria");
const buscador = document.getElementById("buscador");

function dispatchUpdate() {
    document.dispatchEvent(new Event("productosActualizados"));
}

async function cargarProductos() {
    const guardado = localStorage.getItem("productos");
    if (guardado) {
        productos = JSON.parse(guardado);
    } else {
        try {
            const res = await fetch("data/productos.json");
            productos = await res.json();
            productos = productos.map(p => ({ ...p, stock: Number(p.stock || 0) }));
            guardarProductos();
        } catch (err) {
            console.error("Error cargando productos.json", err);
            productos = [];
        }
    }
    poblarCategorias();
    cargarStock();
    dispatchUpdate();
}

function cargarStock(lista = productos) {
    let categoria = filtroCategoria?.value || "";
    let texto = buscador?.value?.toLowerCase() || "";

    let items = lista.filter(p => {
        const coincideCat = categoria ? p.categoria === categoria : true;
        const coincideTxt = texto ? (p.nombre.toLowerCase().includes(texto) || (p.categoria && p.categoria.toLowerCase().includes(texto))) : true;
        return coincideCat && coincideTxt;
    });

    stockContainer.innerHTML = "";

    if (items.length === 0) {
        stockContainer.innerHTML = `<tr><td colspan="5" style="text-align:center">No se encontraron productos.</td></tr>`;
        return;
    }

    items.forEach(prod => {
        const isLow = (Number(prod.stock) <= 2);
        const rowClass = isLow ? "low-stock-row" : "";
        const iconLow = isLow ? '<i class="fa-solid fa-triangle-exclamation" title="Stock Bajo"></i> ' : '';

        stockContainer.innerHTML += `
            <tr class="${rowClass}">
                <td>${iconLow} <b>${prod.nombre}</b></td>
                <td><span class="badge">${prod.categoria || "-"}</span></td>
                <td>
                    $ <input type="number" class="table-input" value="${prod.precio}" onchange="editarPrecio(${prod.id}, this.value)">
                </td>
                <td>
                    <div style="display:flex; align-items:center; gap:5px;">
                        <button class="btn-sm btn-outline" onclick="restarStock(${prod.id})">-</button>
                        <input type="number" class="table-input" style="width:50px" value="${prod.stock}" onchange="editarStock(${prod.id}, this.value)">
                        <button class="btn-sm btn-outline" onclick="sumarStock(${prod.id})">+</button>
                    </div>
                </td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="eliminarProducto(${prod.id})">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

function poblarCategorias() {
    if (!filtroCategoria) return;
    const cats = Array.from(new Set(productos.map(p => p.categoria || "Sin categoría")));
    // Mantener la primera opción y agregar el resto
    filtroCategoria.innerHTML = `<option value="">Todas las categorías</option>` + cats.map(c => `<option value="${c}">${c}</option>`).join("");
}

// --- Funciones de ABM (igual que antes pero con feedback visual si es necesario) ---
function agregarProducto() {
    const nombreEl = document.getElementById("nuevoNombre");
    const categoriaEl = document.getElementById("nuevaCategoria");
    const precioEl = document.getElementById("nuevoPrecio");
    const stockEl = document.getElementById("nuevoStock");

    const nombre = nombreEl?.value.trim();
    const categoria = categoriaEl?.value.trim() || "General";
    const precio = Number(precioEl?.value);
    const stockInicial = Number(stockEl?.value) || 0;

    if (!nombre || !precio) {
        Swal.fire("Faltan datos", "Completá nombre y precio", "warning");
        return;
    }

    const nuevo = {
        id: Date.now(),
        categoria,
        nombre,
        precio: Number(precio),
        stock: Number(stockInicial)
    };

    productos.push(nuevo);
    guardarProductos();
    poblarCategorias();
    cargarStock();
    
    // Limpiar form
    nombreEl.value = ""; categoriaEl.value = ""; precioEl.value = ""; stockEl.value = "";
    
    // Ocultar formulario para limpiar la vista
    document.getElementById('form-agregar-container').classList.add('oculto');
    
    const Toast = Swal.mixin({
        toast: true, position: 'top-end', showConfirmButton: false, timer: 3000
    });
    Toast.fire({ icon: 'success', title: 'Producto agregado' });
}

function editarPrecio(id, nuevoPrecio) {
    const p = productos.find(x => x.id === id); if (!p) return;
    p.precio = Number(nuevoPrecio);
    guardarProductos();
}

function editarStock(id, nuevoValor) {
    const p = productos.find(x => x.id === id); if (!p) return;
    p.stock = Number(nuevoValor);
    guardarProductos();
    cargarStock(); // Recargar para actualizar colores si baja stock
}

function sumarStock(id) {
    const p = productos.find(x => x.id === id); if (!p) return;
    p.stock = Number(p.stock || 0) + 1;
    guardarProductos(); cargarStock();
}

function restarStock(id) {
    const p = productos.find(x => x.id === id); if (!p) return;
    if (p.stock > 0) p.stock = Number(p.stock) - 1;
    guardarProductos(); cargarStock();
}

function eliminarProducto(id) {
    Swal.fire({
        title: "¿Borrar producto?",
        text: "No podrás deshacer esto",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: "Sí, borrar",
        cancelButtonText: "Cancelar",
    }).then(res => {
        if (res.isConfirmed) {
            productos = productos.filter(p => p.id !== id);
            guardarProductos();
            poblarCategorias();
            cargarStock();
            Swal.fire("Eliminado", "", "success");
        }
    });
}

function guardarProductos() {
    localStorage.setItem("productos", JSON.stringify(productos));
    dispatchUpdate();
}

function aplicarFiltros() { cargarStock(); }

function reponerTodo() {
    Swal.fire({
        title: 'Reponer Stock Masivo',
        input: 'number',
        inputLabel: 'Cantidad a fijar en TODOS los productos',
        inputValue: 10,
        showCancelButton: true,
        confirmButtonColor: '#10b981',
    }).then(result => {
        if (result.isConfirmed) {
            const cantidad = Number(result.value);
            productos = productos.map(p => ({ ...p, stock: cantidad }));
            guardarProductos();
            cargarStock();
            Swal.fire('Listo', `Stock actualizado a ${cantidad}`, 'success');
        }
    });
}

function exportarStock() {
    const dataStr = JSON.stringify(productos, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `stock_${new Date().toISOString().slice(0,10)}.json`; a.click();
    URL.revokeObjectURL(url);
}

document.addEventListener("DOMContentLoaded", cargarProductos);


// js/stock.js (Agregar al final del archivo)

// js/stock.js (Función modificada con Buscador)

function abrirVentaRapida() {
    // Generamos la lista inicial de todos los productos en formato DIV
    const productosHTML = productos.map(p => 
        // Usamos un div con data-attributes para almacenar la información del producto
        `<div class="product-result" data-id="${p.id}" data-stock="${p.stock}" data-precio="${p.precio}" data-nombre="${p.nombre}" style="padding: 5px; cursor: pointer; border-bottom: 1px dashed #eee;">
            ${p.nombre} ($${p.precio}) (Stock: ${p.stock})
        </div>`
    ).join('');

    const htmlContent = `
        <div style="text-align: left;">
            <label for="swal-buscador" style="font-weight:bold;">Buscar Producto:</label>
            <input id="swal-buscador" class="swal2-input" type="text" placeholder="Escribe para buscar..." style="width: 100%; margin-bottom: 10px;">
            
            <div id="swal-resultados" style="max-height: 200px; overflow-y: auto; border: 1px solid #ccc; padding: 5px; border-radius: 5px; margin-bottom: 15px;">
                ${productosHTML}
            </div>
            
            <p id="producto-seleccionado" style="font-weight: bold; margin-bottom: 10px; color: #10b981;">Producto Seleccionado: Ninguno</p>

            <label for="swal-cantidad" style="font-weight:bold;">Cantidad:</label>
            <input id="swal-cantidad" class="swal2-input" type="number" value="1" min="1" style="width: 100%;">
        </div>
    `;

    // Variable de estado local para almacenar el ID seleccionado
    let selectedProductId = null;

    Swal.fire({
        title: 'Venta Rápida ',
        html: htmlContent,
        icon: 'info',
        width: 450, 
        margin: 0,
        confirmButtonText: 'Confirmar Venta',
        showCancelButton: true,
        confirmButtonColor: '#f59e0b',
        
        
        didOpen: () => {
            const buscadorEl = document.getElementById('swal-buscador');
            const resultadosEl = document.getElementById('swal-resultados');
            const productoSelEl = document.getElementById('producto-seleccionado');

            // 1. Función para renderizar los resultados filtrados
            const renderResults = (searchTerm = '') => {
                const term = searchTerm.toLowerCase();
                const filteredProducts = productos.filter(p => p.nombre.toLowerCase().includes(term));
                
                resultadosEl.innerHTML = filteredProducts.map(p => `
                    <div class="product-result" data-id="${p.id}" data-stock="${p.stock}" data-precio="${p.precio}" data-nombre="${p.nombre}" style="padding: 5px; cursor: pointer; border-bottom: 1px dashed #eee;">
                        ${p.nombre} ($${p.precio}) (Stock: ${p.stock})
                    </div>
                `).join('');
            };

            // 2. Evento de búsqueda (filtra la lista al escribir)
            buscadorEl.addEventListener('keyup', (e) => {
                renderResults(e.target.value);
            });
            
            // 3. Evento de selección (al hacer click en un resultado)
            resultadosEl.addEventListener('click', (e) => {
                const target = e.target.closest('.product-result');
                if (target) {
                    selectedProductId = Number(target.getAttribute('data-id'));
                    const nombre = target.getAttribute('data-nombre');
                    
                    // Actualiza el texto de producto seleccionado
                    productoSelEl.innerHTML = `Producto Seleccionado: <b>${nombre}</b>`;
                    
                    // Opcional: Oculta los resultados y enfoca la cantidad para agilizar
                    resultadosEl.style.display = 'none';
                    document.getElementById('swal-cantidad').focus();
                }
            });

            buscadorEl.addEventListener('focus', () => {
                resultadosEl.style.display = 'block';
                renderResults(buscadorEl.value);
            });
        },

        preConfirm: () => {
            const inputCantidad = document.getElementById('swal-cantidad');
            const cantidad = Number(inputCantidad.value);
            
            // 1. Validar si se seleccionó un producto
            if (!selectedProductId) {
                Swal.showValidationMessage('Debes seleccionar un producto del buscador.');
                return false;
            }
            
            // 2. Encontrar el producto y sus datos para la validación de stock
            const producto = productos.find(p => p.id === selectedProductId);
            
            if (!producto) {
                Swal.showValidationMessage('Error: Producto no encontrado.');
                return false;
            }
            
            const stockDisponible = Number(producto.stock);
            const precio = Number(producto.precio);

            if (cantidad <= 0 || isNaN(cantidad)) {
                Swal.showValidationMessage('La cantidad debe ser 1 o más.');
                return false;
            }
            if (cantidad > stockDisponible) {
                Swal.showValidationMessage(`Stock insuficiente. Solo quedan ${stockDisponible}.`);
                return false;
            }
            
            // Retorna los datos para la función de confirmación
            return { id: selectedProductId, cantidad, precio };
        }
    }).then(result => {
        if (result.isConfirmed) {
            const { id, cantidad, precio } = result.value;
            confirmarVentaRapida(id, cantidad, precio);
        }
    });
}


function confirmarVentaRapida(id, cantidad, precio) {
    const productoIndex = productos.findIndex(p => p.id === id);
    if (productoIndex === -1) return;

    const producto = productos[productoIndex];
    const totalVenta = precio * cantidad;

    // 1. Decrementar Stock
    producto.stock -= cantidad;
    
    // 2. Guardar Stock y forzar actualización de vista
    guardarProductos(); 
    cargarStock();

    // 3. Sumar el monto a la Caja del Día
    document.dispatchEvent(new CustomEvent('montoASumar', { detail: totalVenta }));

    Swal.fire({
        toast: true, position: 'top-end', showConfirmButton: false, timer: 2500,
        icon: 'success', 
        title: `Venta Rápida: ${cantidad}x ${producto.nombre}`,
        text: `Se sumaron $${totalVenta.toLocaleString('es-AR')} a la caja.`,
        customClass: { popup: 'swal2-ventarapida' }
    });
}


function confirmarVentaRapida(id, cantidad, precio) {
    const productoIndex = productos.findIndex(p => p.id === id);
    if (productoIndex === -1) return;

    const producto = productos[productoIndex];
    const totalVenta = precio * cantidad;

    // 1. Decrementar Stock
    producto.stock -= cantidad;
    
    // 2. Guardar Stock y forzar actualización de vista
    guardarProductos(); // Guarda y dispara el evento "productosActualizados"
    cargarStock();

    // 3. Sumar el monto a la Caja del Día
    document.dispatchEvent(new CustomEvent('montoASumar', { detail: totalVenta }));

    Swal.fire({
        toast: true, position: 'top-end', showConfirmButton: false, timer: 2500,
        icon: 'success', 
        title: `Venta Rápida: ${cantidad}x ${producto.nombre}`,
        text: `Se sumaron $${totalVenta.toLocaleString('es-AR')} a la caja.`,
        customClass: { popup: 'swal2-ventarapida' }
    });
}