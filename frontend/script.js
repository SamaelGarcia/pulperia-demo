// ============================================
// CONFIGURACIÓN
// ============================================

// CAMBIA ESTA URL por la de tu API desplegada en Render
// Para local: http://localhost:3000
// Para producción: https://tu-api.onrender.com
const API_URL = 'http://localhost:3000';

// ============================================
// ELEMENTOS DEL DOM
// ============================================
const productoSelect = document.getElementById('producto-select');
const productoNombre = document.getElementById('producto-nombre');
const cantidadInput = document.getElementById('cantidad');
const precioInput = document.getElementById('precio');
const vendedorInput = document.getElementById('vendedor');
const subtotalPreview = document.getElementById('subtotal-preview');
const btnRegistrar = document.getElementById('btn-registrar');
const btnActualizar = document.getElementById('btn-actualizar');
const btnServerless = document.getElementById('btn-serverless');
const btnProductos = document.getElementById('btn-productos');
const listaVentas = document.getElementById('lista-ventas');
const totalVentasSpan = document.getElementById('total-ventas');
const totalTransaccionesSpan = document.getElementById('total-transacciones');
const apiStatusSpan = document.getElementById('api-status');
const contenedorIdSpan = document.getElementById('contenedor-id');
const apiUrlSpan = document.getElementById('api-url');
const mensajeDiv = document.getElementById('mensaje');

// ============================================
// PRODUCTOS PREDEFINIDOS (respaldo)
// ============================================
const productosRespaldo = [
    { id: 1, nombre: 'Café Molido 1lb', precio: 85 },
    { id: 2, nombre: 'Azúcar 2lb', precio: 45 },
    { id: 3, nombre: 'Leche Entera 1L', precio: 32 },
    { id: 4, nombre: 'Pan Francés', precio: 15 },
    { id: 5, nombre: 'Huevos (docena)', precio: 48 },
    { id: 6, nombre: 'Mantequilla 500g', precio: 55 },
    { id: 7, nombre: 'Arroz 2lb', precio: 38 },
    { id: 8, nombre: 'Frijoles 2lb', precio: 42 },
    { id: 9, nombre: 'Gaseosa 3L', precio: 45 },
    { id: 10, nombre: 'Galletas', precio: 25 }
];

// ============================================
// FUNCIONES DE UTILIDAD
// ============================================

function mostrarMensaje(texto, tipo) {
    mensajeDiv.textContent = texto;
    mensajeDiv.className = `mensaje ${tipo}`;
    setTimeout(() => {
        mensajeDiv.textContent = '';
        mensajeDiv.className = 'mensaje';
    }, 3000);
}

function formatearLempiras(valor) {
    return `L ${Number(valor).toFixed(2)}`;
}

function actualizarSubtotal() {
    const cantidad = parseFloat(cantidadInput.value) || 0;
    const precio = parseFloat(precioInput.value) || 0;
    const subtotal = cantidad * precio;
    subtotalPreview.textContent = formatearLempiras(subtotal);
}

// ============================================
// CARGAR PRODUCTOS EN EL SELECT
// ============================================
async function cargarProductos() {
    try {
        const response = await fetch(`${API_URL}/api/productos`);
        const data = await response.json();
        
        let productosLista = productosRespaldo;
        if (data.success && data.productos && data.productos.length > 0) {
            productosLista = data.productos;
        }
        
        productoSelect.innerHTML = '<option value="">-- Seleccionar producto --</option>';
        productosLista.forEach(producto => {
            const option = document.createElement('option');
            option.value = producto.id;
            option.textContent = `${producto.nombre} - ${formatearLempiras(producto.precio)}`;
            option.dataset.nombre = producto.nombre;
            option.dataset.precio = producto.precio;
            productoSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error cargando productos:', error);
        // Usar respaldo
        productoSelect.innerHTML = '<option value="">-- Seleccionar producto --</option>';
        productosRespaldo.forEach(producto => {
            const option = document.createElement('option');
            option.value = producto.id;
            option.textContent = `${producto.nombre} - ${formatearLempiras(producto.precio)}`;
            option.dataset.nombre = producto.nombre;
            option.dataset.precio = producto.precio;
            productoSelect.appendChild(option);
        });
    }
}

// Evento: seleccionar producto
productoSelect.addEventListener('change', () => {
    const selectedOption = productoSelect.options[productoSelect.selectedIndex];
    if (selectedOption.value) {
        productoNombre.value = selectedOption.dataset.nombre;
        precioInput.value = selectedOption.dataset.precio;
        actualizarSubtotal();
    } else {
        productoNombre.value = '';
        precioInput.value = '';
        actualizarSubtotal();
    }
});

// Eventos para actualizar subtotal
cantidadInput.addEventListener('input', actualizarSubtotal);
precioInput.addEventListener('input', actualizarSubtotal);

// ============================================
// REGISTRAR VENTA
// ============================================
async function registrarVenta() {
    const producto_nombre = productoNombre.value.trim();
    const cantidad = parseFloat(cantidadInput.value);
    const precio_unitario = parseFloat(precioInput.value);
    const vendedor = vendedorInput.value.trim() || 'Mostrador';
    
    if (!producto_nombre) {
        mostrarMensaje('❌ Por favor selecciona o escribe un producto', 'error');
        return;
    }
    
    if (!cantidad || cantidad <= 0) {
        mostrarMensaje('❌ Ingresa una cantidad válida', 'error');
        return;
    }
    
    if (!precio_unitario || precio_unitario <= 0) {
        mostrarMensaje('❌ Ingresa un precio válido', 'error');
        return;
    }
    
    const subtotal = cantidad * precio_unitario;
    
    const venta = {
        producto_id: productoSelect.value || null,
        producto_nombre,
        cantidad,
        precio_unitario,
        subtotal,
        vendedor
    };
    
    btnRegistrar.disabled = true;
    btnRegistrar.textContent = '⏳ Registrando...';
    
    try {
        const response = await fetch(`${API_URL}/api/ventas`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(venta)
        });
        
        const data = await response.json();
        
        if (data.success) {
            mostrarMensaje(`✅ Venta registrada: ${producto_nombre} x${cantidad} - ${formatearLempiras(subtotal)}`, 'success');
            
            productoNombre.value = '';
            precioInput.value = '';
            cantidadInput.value = '1';
            vendedorInput.value = '';
            actualizarSubtotal();
            
            cargarVentas();
        } else {
            mostrarMensaje(`❌ Error: ${data.error}`, 'error');
        }
    } catch (error) {
        console.error('Error al registrar:', error);
        mostrarMensaje(`❌ Error de conexión: ${error.message}`, 'error');
    } finally {
        btnRegistrar.disabled = false;
        btnRegistrar.textContent = '💾 Registrar Venta';
    }
}

// ============================================
// CARGAR VENTAS (Reporte)
// ============================================
async function cargarVentas() {
    try {
        const response = await fetch(`${API_URL}/api/ventas`);
        const data = await response.json();
        
        if (data.success) {
            totalVentasSpan.textContent = formatearLempiras(data.total_ventas || 0);
            totalTransaccionesSpan.textContent = data.total_registros || 0;
            
            if (data.ventas && data.ventas.length > 0) {
                listaVentas.innerHTML = '';
                data.ventas.slice(0, 10).forEach(venta => {
                    const ventaDiv = document.createElement('div');
                    ventaDiv.className = 'venta-item';
                    ventaDiv.innerHTML = `
                        <div class="venta-info">
                            <div class="venta-producto">${venta.producto_nombre} x${venta.cantidad}</div>
                            <div class="venta-detalle">${venta.vendedor || 'Mostrador'} • ${new Date(venta.fecha).toLocaleString('es-HN')}</div>
                        </div>
                        <div class="venta-monto">${formatearLempiras(venta.subtotal)}</div>
                    `;
                    listaVentas.appendChild(ventaDiv);
                });
            } else {
                listaVentas.innerHTML = '<div class="empty-state">📭 No hay ventas registradas aún</div>';
            }
        }
    } catch (error) {
        console.error('Error al cargar ventas:', error);
        listaVentas.innerHTML = '<div class="empty-state">⚠️ Error al conectar con la API</div>';
    }
}

// ============================================
// VER PRODUCTOS (NUEVA FUNCIÓN)
// ============================================
async function verProductos() {
    try {
        const response = await fetch(`${API_URL}/api/productos`);
        const data = await response.json();
        
        if (data.success && data.productos && data.productos.length > 0) {
            let mensaje = "📦 PRODUCTOS DISPONIBLES:\n\n";
            data.productos.forEach(p => {
                mensaje += `• ${p.nombre} - ${formatearLempiras(p.precio)}\n`;
            });
            mensaje += `\n💰 Total de productos: ${data.productos.length}`;
            alert(mensaje);
        } else {
            // Usar respaldo
            let mensaje = "📦 PRODUCTOS DISPONIBLES (local):\n\n";
            productosRespaldo.forEach(p => {
                mensaje += `• ${p.nombre} - ${formatearLempiras(p.precio)}\n`;
            });
            alert(mensaje);
        }
    } catch (error) {
        console.error('Error al ver productos:', error);
        let mensaje = "📦 PRODUCTOS DISPONIBLES (local):\n\n";
        productosRespaldo.forEach(p => {
            mensaje += `• ${p.nombre} - ${formatearLempiras(p.precio)}\n`;
        });
        alert(mensaje);
    }
}

// ============================================
// FUNCIÓN SERVERLESS (Cierre de Caja)
// ============================================
async function ejecutarServerless() {
    btnServerless.disabled = true;
    btnServerless.textContent = '⏳ Ejecutando Serverless...';
    document.getElementById('serverless-status').textContent = 'Ejecutando...';
    
    try {
        const response = await fetch(`${API_URL}/api/ventas`);
        const data = await response.json();
        
        if (data.success) {
            const total = data.total_ventas || 0;
            const cantidad = data.total_registros || 0;
            
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            const resultado = `⚡ CIERRE DE CAJA (SERVERLESS)\n\n📊 Total recaudado: ${formatearLempiras(total)}\n🧾 Transacciones: ${cantidad}\n⏰ ${new Date().toLocaleString('es-HN')}\n\n🤖 Función ejecutada bajo demanda - Sin servidor dedicado`;
            
            mostrarMensaje(resultado, 'success');
            document.getElementById('serverless-status').textContent = `Ejecutado a las ${new Date().toLocaleTimeString()}`;
            alert(resultado);
        }
    } catch (error) {
        console.error('Error en serverless:', error);
        mostrarMensaje('❌ Error al ejecutar función serverless', 'error');
        document.getElementById('serverless-status').textContent = 'Error';
    } finally {
        btnServerless.disabled = false;
        btnServerless.textContent = '⚡ Cierre de Caja (Serverless)';
        setTimeout(() => {
            if (document.getElementById('serverless-status').textContent !== 'Error') {
                document.getElementById('serverless-status').textContent = 'Listo';
            }
        }, 3000);
    }
}

// ============================================
// VERIFICAR ESTADO DE LA API
// ============================================
async function verificarAPI() {
    try {
        const response = await fetch(`${API_URL}/`);
        const data = await response.json();
        
        apiStatusSpan.textContent = '✅ Conectado';
        apiStatusSpan.style.color = '#4CAF50';
        
        const containerResponse = await fetch(`${API_URL}/api/contenedor-info`);
        const containerData = await containerResponse.json();
        
        if (containerData.success) {
            contenedorIdSpan.textContent = containerData.info.contenedor_id || 'Ejecutándose';
        }
        
        apiUrlSpan.textContent = API_URL;
        
    } catch (error) {
        console.error('API no disponible:', error);
        apiStatusSpan.textContent = '❌ Sin conexión';
        apiStatusSpan.style.color = '#f44336';
        contenedorIdSpan.textContent = 'No disponible (API apagada)';
    }
}

// ============================================
// INICIALIZACIÓN
// ============================================
function init() {
    cargarProductos();
    verificarAPI();
    cargarVentas();
    
    btnRegistrar.addEventListener('click', registrarVenta);
    btnActualizar.addEventListener('click', cargarVentas);
    btnServerless.addEventListener('click', ejecutarServerless);
    btnProductos.addEventListener('click', verProductos);
    
    setInterval(cargarVentas, 30000);
    
    console.log('🚀 Dashboard inicializado');
    console.log('📡 API URL:', API_URL);
}

document.addEventListener('DOMContentLoaded', init);