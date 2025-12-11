// js/caja.js
let cajaTotal = Number(localStorage.getItem("cajaTotal")) || 0;
let historialCaja = JSON.parse(localStorage.getItem("historialCaja")) || [];
let miGrafico; // Variable global para controlar la instancia del gráfico

// Escuchar evento desde turnos para sumar a la caja
document.addEventListener('montoASumar', (e) => {
    const monto = Number(e.detail) || 0;
    if (monto > 0) {
        sumarCaja(monto);
    }
});

function actualizarCaja() {
    const el = document.getElementById("totalCaja");
    if (el) el.innerText = cajaTotal;
    
    // ⭐⭐ LLAMADA CLAVE: Renderiza el gráfico cada vez que la caja se actualiza
    renderizarGrafico(); 
}

function sumarCaja(monto) {
    cajaTotal += Number(monto || 0);
    localStorage.setItem("cajaTotal", cajaTotal);
    actualizarCaja();
}

function reiniciarCaja() {
    Swal.fire({
        title: "¿Reiniciar caja?",
        text: "Esto pondrá la caja en $0",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Reiniciar",
        confirmButtonColor: '#f59e0b'
    }).then(res => {
        if (res.isConfirmed) {
            cajaTotal = 0;
            localStorage.setItem("cajaTotal", 0);
            actualizarCaja();
            Swal.fire("Caja reiniciada", "", "success");
        }
    });
}

function cerrarCaja() {
    const fecha = new Date().toLocaleDateString();
    Swal.fire({
        title: "¿Cerrar caja?",
        html: `<p>Total del día: $<b>${cajaTotal.toLocaleString('es-AR')}</b></p><p>Se guardará en el historial.</p>`,
        showCancelButton: true,
        confirmButtonText: "Cerrar y guardar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: '#10b981'
    }).then(res => {
        if (res.isConfirmed) {
            historialCaja.push({ fecha: fecha, total: cajaTotal });
            localStorage.setItem("historialCaja", JSON.stringify(historialCaja));
            cajaTotal = 0;
            localStorage.setItem("cajaTotal", 0);
            actualizarCaja(); // Esto llama a renderizarGrafico()
            Swal.fire("Caja cerrada", "El total fue guardado en el historial.", "success");
        }
    });
}

function verHistorial() {
    if (historialCaja.length === 0) {
        Swal.fire("Sin historial", "Aún no cerraste ninguna caja", "info");
        return;
    }
    let html = "<ul>";
    historialCaja.forEach(reg => { html += `<li>${reg.fecha}: <b>$${reg.total.toLocaleString('es-AR')}</b></li>`; });
    html += "</ul>";
    Swal.fire({ title: "Historial de Caja", html: html, width: 400 });
}


// ⭐⭐ FUNCIÓN DE GRÁFICO (Nueva e importante)
function renderizarGrafico() {
    const ctx = document.getElementById('graficoCaja');
    if (!ctx) return; // Si el canvas no existe, no hace nada

    // Obtenemos los últimos 7 registros del historial
    const ultimos = historialCaja.slice(-7); 
    const etiquetas = ultimos.map(h => h.fecha);
    const valores = ultimos.map(h => h.total);

    // Si ya existe el gráfico, lo destruimos para actualizar los datos
    if (miGrafico) {
        miGrafico.destroy();
    }

    miGrafico = new Chart(ctx, {
        type: 'bar', // Gráfico de barras
        data: {
            labels: etiquetas,
            datasets: [{
                label: 'Recaudación ($)',
                data: valores,
                backgroundColor: 'rgba(16, 185, 129, 0.7)', // Verde
                borderColor: '#10b981',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}


document.addEventListener("DOMContentLoaded", actualizarCaja);

