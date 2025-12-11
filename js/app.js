// js/app.js
function mostrarSeccion(id, btnElement) {
    // Ocultar todas las secciones
    document.querySelectorAll(".seccion").forEach(sec => sec.classList.add("oculto"));
    // Mostrar la seleccionada
    document.getElementById(id).classList.remove("oculto");

    // Actualizar título
    const titulos = {
        'stock': 'Gestión de Stock',
        'turnos': 'Control de Canchas',
        'caja': 'Caja Diaria'
    };
    const titleEl = document.getElementById("page-title");
    if(titleEl) titleEl.innerText = titulos[id] || 'Gestión';

    // Manejo de clase activa en el menú
    if (btnElement) {
        document.querySelectorAll(".nav-btn").forEach(btn => btn.classList.remove("active"));
        btnElement.classList.add("active");
    }
}
