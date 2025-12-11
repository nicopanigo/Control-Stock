// js/turnos.js
let productosTurno = [];
let contTurnos = document.getElementById("lista-turnos");

// Cargar productos desde localStorage o JSON
async function cargarProductosTurno() {
    const guardado = localStorage.getItem("productos");
    if (guardado) {
        productosTurno = JSON.parse(guardado);
    } else {
        const res = await fetch("data/productos.json");
        productosTurno = await res.json();
    }
}

// Escuchar cambios en stock
document.addEventListener("productosActualizados", async () => {
    await cargarProductosTurno();
    cargarTurnos();
});

// TURNOS: migración y carga desde localStorage o valor por defecto
let turnos = JSON.parse(localStorage.getItem("turnos")) || [
    { hora: "17:00", precioTurno: 56000, pagado: false, consumo: [], total: 0 },
    { hora: "18:00", precioTurno: 66000, pagado: false, consumo: [], total: 0 },
    { hora: "19:00", precioTurno: 66000, pagado: false, consumo: [], total: 0 },
    { hora: "20:00", precioTurno: 66000, pagado: false, consumo: [], total: 0 },
    { hora: "21:00", precioTurno: 66000, pagado: false, consumo: [], total: 0 },
    { hora: "22:00", precioTurno: 66000, pagado: false, consumo: [], total: 0 },
];

// migrar turnos viejos que no tuvieran precioTurno / pagado
turnos = turnos.map(t => ({
    hora: t.hora,
    precioTurno: t.precioTurno || 66000,
    pagado: typeof t.pagado === 'boolean' ? t.pagado : false,
    consumo: Array.isArray(t.consumo) ? t.consumo : [],
    total: Number(t.total || 0)
}));
guardarTurnos();

// guardarTurnos
function guardarTurnos() {
    localStorage.setItem("turnos", JSON.stringify(turnos));
}

// DIBUJAR TURNOS

function cargarTurnos() {
    if (!productosTurno || productosTurno.length === 0) {
        cargarProductosTurno();
    }

    contTurnos.innerHTML = "";

    turnos.forEach((t, i) => {
        const estadoClass = t.pagado ? 'pagado' : 'impago';
        const estadoTexto = t.pagado ? '<i class="fa-solid fa-check"></i> PAGADO' : '<i class="fa-solid fa-clock"></i> PENDIENTE';
        const totalFinal = t.precioTurno + t.total;

        contTurnos.innerHTML += `
            <div class="turno-card ${estadoClass}">
                <div class="turno-header">
                    <h3><i class="fa-regular fa-futbol"></i> ${t.hora}</h3>
                    <span class="badge">${estadoTexto}</span>
                </div>

                <div class="turno-body">
                    <div style="display:flex; gap:5px; margin-bottom:10px;">
                        <select id="productoSelect${i}" style="flex:1">
                            <option value="">+ Agregar consumo</option>
                            ${productosTurno.map(p => `<option value="${p.id}">${p.nombre} - $${p.precio}</option>`).join("")}
                        </select>
                        <button class="btn btn-primary btn-sm" onclick="agregarConsumo(${i})"><i class="fa-solid fa-plus"></i></button>
                    </div>

            <ul class="turno-list">
                ${t.consumo.length === 0 ? '<li style="color:#aaa; font-style:italic">Sin consumos extra</li>' : ''}
                
                ${t.consumo.map((c, cIndex) => `
                    <li>
                        <span>${c.nombre}</span> 
                        <span style="display:flex; align-items:center; gap:5px;">
                            $${c.precio}
                            <button class="btn btn-danger btn-sm" onclick="eliminarConsumo(${i}, ${cIndex})">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </span>
                    </li>
                `).join("")}
            </ul>
                </div>

<div class="turno-footer">
<small>Cancha: $${t.precioTurno}</small><br>
<span class="turno-total">Total: $${totalFinal}</span>
</div>
<div style="display:flex; gap:5px;">
                        <button class="btn btn-secondary btn-sm" onclick="mostrarCuenta(${i})" title="Ver detalle de consumo">
                            <i class="fa-solid fa-receipt"></i>
                        </button>
<button class="btn btn-sm ${t.pagado ? 'btn-secondary' : 'btn-primary'}" onclick="marcarPago(${i})">
<i class="fa-solid fa-dollar-sign"></i>
</button>
<button class="btn btn-danger btn-sm" onclick="cerrarTurno(${i})" title="Finalizar  y            limpiar">
                    <i class="fa-solid fa-check-double"></i>
                </button>        `;
    });
}

// AGREGAR CONSUMO
function agregarConsumo(i) {
    let select = document.getElementById(`productoSelect${i}`);
    let id = Number(select.value);
    if (!id) {
        Swal.fire("Elegí un producto", "", "warning"); return;
    }

    let producto = productosTurno.find(p => p.id === id);
    if (!producto) { Swal.fire("Error", "Producto no encontrado", "error"); return; }

    if (producto.stock <= 0) {
        Swal.fire("Sin stock", "No queda stock disponible", "error"); return;
    }

    producto.stock--;
    turnos[i].consumo.push({ nombre: producto.nombre, precio: producto.precio });
    turnos[i].total += producto.precio;

    // guardar cambios
    localStorage.setItem("productos", JSON.stringify(productosTurno));
    guardarTurnos();
    cargarTurnos();

    // dispatch evento montoASumar para que caja lo sume
    document.dispatchEvent(new CustomEvent('montoASumar', { detail: Number(producto.precio) }));
}

// MARCAR PAGO
function marcarPago(i) {
    turnos[i].pagado = !turnos[i].pagado;

    if (turnos[i].pagado) {
        // dispatch evento en lugar de llamar directamente
        document.dispatchEvent(new CustomEvent('montoASumar', { detail: Number(turnos[i].precioTurno) }));
        Swal.fire("Turno Pagado", "Se marcó como pagado", "success");
    } else {
        Swal.fire("Pago eliminado", "El turno vuelve a impago", "info");
    }

    guardarTurnos();
    cargarTurnos();
}

// CERRAR TURNO
function cerrarTurno(i) {
    Swal.fire("Turno cerrado", "El turno fue finalizado", "success");
    turnos[i].consumo = [];
    turnos[i].total = 0;
    turnos[i].pagado = false;
    guardarTurnos();
    cargarTurnos();
}

// inicio
document.addEventListener("DOMContentLoaded", async () => {
    await cargarProductosTurno();
    cargarTurnos();
});

// js/turnos.js (Agrega al final del archivo)

function eliminarConsumo(turnoIndex, consumoIndex) {
    const turno = turnos[turnoIndex];
    if (!turno) return;

    const consumoItem = turno.consumo[consumoIndex];
    if (!consumoItem) return;

    Swal.fire({
        title: `¿Eliminar ${consumoItem.nombre}?`,
        text: "El stock se repondrá automáticamente.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar",
    }).then(result => {
        if (result.isConfirmed) {
            
            // 1. Descontar el precio del total del turno
            turno.total -= consumoItem.precio;

            // 2. Reponer stock del producto
            // Buscamos el producto en la lista global de stock por su nombre
            const productoEnStock = productosTurno.find(p => p.nombre === consumoItem.nombre);
            if (productoEnStock) {
                productoEnStock.stock++;
                localStorage.setItem("productos", JSON.stringify(productosTurno));
                
                // Avisar al módulo de stock (stock.js) para que actualice su tabla
                document.dispatchEvent(new Event("productosActualizados"));
            }

            // 3. Eliminar el item del array de consumo
            turno.consumo.splice(consumoIndex, 1);

            // 4. Guardar y refrescar la vista
            guardarTurnos();
            cargarTurnos();
            
            Swal.fire({
                toast: true, position: 'top-end', showConfirmButton: false, timer: 2000,
                icon: 'success', title: `Consumo de ${consumoItem.nombre} eliminado`
            });
        }
    });
}

// js/turnos.js (Agregar al final del archivo)

function mostrarCuenta(i) {
    const turno = turnos[i];
    if (!turno) return;

    // Función auxiliar para formatear números como moneda local
    const formatNumber = (num) => Number(num || 0).toLocaleString('es-AR');
    
    const totalFinal = turno.precioTurno + turno.total;

    // Generar el detalle del consumo (productos extra)
    let detalleConsumoHTML = '';
    if (turno.consumo.length > 0) {
        detalleConsumoHTML = turno.consumo.map(c => `
            <div style="display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px dotted #ccc;">
                <span style="text-align:left;">1x ${c.nombre}</span>
                <span style="text-align:right;">$${formatNumber(c.precio)}</span>
            </div>
        `).join('');
    } else {
        detalleConsumoHTML = '<p style="text-align:center; color:#999; margin-top:10px;">No hubo consumos extras.</p>';
    }

    // Contenido HTML del recibo
    const htmlContent = `
        <div style="text-align: left; font-family: sans-serif; font-size: 14px; width: 90%; max-width: 300px; margin: auto;">
            <h4 style="text-align: center; margin-bottom: 15px; padding-bottom: 5px; border-bottom: 2px solid #333; font-size: 1.4em;">CUENTA TURNO ${turno.hora}</h4>
            
            <div style="display: flex; justify-content: space-between; padding: 5px 0;">
                <span style="font-weight: bold; color: #1f2937;">Precio Cancha</span>
                <span style="font-weight: bold; color: #1f2937;">$${formatNumber(turno.precioTurno)}</span>
            </div>
            
            <hr style="border-top: 1px dashed #ccc; margin: 10px 0;">

            <p style="font-weight: bold; margin-bottom: 5px; color: #6b7280;">Consumos Extras:</p>
            ${detalleConsumoHTML}

            <div style="display: flex; justify-content: space-between; padding: 5px 0; margin-top: 10px; font-style: italic; color: #4b5563; border-top: 1px solid #eee;">
                <span>Subtotal Consumos</span>
                <span>$${formatNumber(turno.total)}</span>
            </div>

            <hr style="border-top: 3px double #333; margin: 15px 0;">

            <div style="display: flex; justify-content: space-between; font-size: 1.4em; font-weight: bold; color: #10b981;">
                <span>TOTAL A PAGAR:</span>
                <span>$${formatNumber(totalFinal)}</span>
            </div>
        </div>
    `;

    Swal.fire({
        title: 'Detalle de la Cuenta',
        html: htmlContent,
        showConfirmButton: true,
        confirmButtonText: 'Cerrar',
        // Opción extra para imprimir si la quieres implementar
        showDenyButton: true, 
        denyButtonText: '<i class="fa-solid fa-print"></i> Imprimir Cuenta',
        didDeny: () => {
             // Aquí se llamaría a una función imprimirCuenta(htmlContent)
             // Dejamos un mensaje por ahora para que sepas dónde implementarlo
             Swal.fire('Imprimir', 'Si quieres imprimir, aquí puedes usar window.open() y window.print() para generar un ticket.', 'info');
        }
    });
}