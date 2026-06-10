// backend/index.js - Versión con PostgreSQL para Local y Render
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ============================================
// CONEXIÓN A POSTGRESQL (Local o Render)
// ============================================
let pool;

if (process.env.DATABASE_URL) {
  // Estamos en Render (o en la nube)
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  console.log('✅ Conectando a PostgreSQL en la nube (Render)');
} else {
  // Estamos en local
  pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'pulperia',
    user: 'postgres',
    password: '1234',
  });
  console.log('✅ Conectando a PostgreSQL local');
}

// ============================================
// CREAR TABLAS E INSERTAR DATOS INICIALES
// ============================================
async function initDB() {
  try {
    // Tabla de productos
    await pool.query(`
      CREATE TABLE IF NOT EXISTS productos (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        precio DECIMAL(10,2) NOT NULL
      )
    `);

    // Tabla de ventas
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ventas (
        id SERIAL PRIMARY KEY,
        producto_id INTEGER,
        producto_nombre VARCHAR(100) NOT NULL,
        cantidad DECIMAL(10,2) NOT NULL,
        precio_unitario DECIMAL(10,2) NOT NULL,
        subtotal DECIMAL(10,2) NOT NULL,
        vendedor VARCHAR(50) DEFAULT 'Mostrador',
        fecha TIMESTAMP DEFAULT NOW()
      )
    `);

    // Insertar productos de ejemplo si la tabla está vacía
    const result = await pool.query('SELECT COUNT(*) FROM productos');
    if (parseInt(result.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO productos (nombre, precio) VALUES
          ('Café Molido 1lb', 85),
          ('Azúcar 2lb', 45),
          ('Leche Entera 1L', 32),
          ('Pan Francés', 15),
          ('Huevos (docena)', 48),
          ('Mantequilla 500g', 55),
          ('Arroz 2lb', 38),
          ('Frijoles 2lb', 42),
          ('Gaseosa 3L', 45),
          ('Galletas', 25)
      `);
      console.log('✅ Productos de ejemplo insertados');
    }

    console.log('✅ Base de datos lista');
  } catch (error) {
    console.error('❌ Error init DB:', error.message);
  }
}

// ============================================
// ENDPOINTS DE LA API
// ============================================

// Ruta raíz
app.get('/', (req, res) => {
  res.json({
    mensaje: '🏪 API de la Pulpería "La Bendición"',
    estado: 'corriendo en la nube',
    base_datos: process.env.DATABASE_URL ? 'PostgreSQL en Render' : 'PostgreSQL local',
    tecnologias: ['Express', 'PostgreSQL', 'Render']
  });
});

// Obtener productos
app.get('/api/productos', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM productos ORDER BY id');
    res.json({ success: true, productos: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Registrar venta
app.post('/api/ventas', async (req, res) => {
  try {
    const { producto_id, producto_nombre, cantidad, precio_unitario, subtotal, vendedor } = req.body;

    const result = await pool.query(
      `INSERT INTO ventas (producto_id, producto_nombre, cantidad, precio_unitario, subtotal, vendedor)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [producto_id || null, producto_nombre, cantidad, precio_unitario, subtotal || (cantidad * precio_unitario), vendedor || 'Mostrador']
    );

    res.json({ success: true, venta: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Obtener ventas
app.get('/api/ventas', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM ventas ORDER BY fecha DESC LIMIT 50');
    const totalResult = await pool.query('SELECT COALESCE(SUM(subtotal), 0) as total FROM ventas');

    res.json({
      success: true,
      total_ventas: parseFloat(totalResult.rows[0].total),
      total_registros: result.rows.length,
      ventas: result.rows
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Info del contenedor
app.get('/api/contenedor-info', (req, res) => {
  res.json({
    success: true,
    info: {
      contenedor_id: process.env.HOSTNAME || 'local',
      plataforma: process.env.DATABASE_URL ? 'Render.com' : 'Local',
      base_datos: process.env.DATABASE_URL ? 'PostgreSQL (Render)' : 'PostgreSQL (Local)',
      node_version: process.version
    }
  });
});

// ============================================
// INICIAR SERVIDOR
// ============================================
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`
  ========================================
  🏪 Pulpería API - Demo de Contenedores
  ========================================
  Servidor corriendo en: http://localhost:${PORT}
  Base de datos: ${process.env.DATABASE_URL ? 'PostgreSQL en Render ✅' : 'PostgreSQL local ✅'}
  Estado: Listo para la exposicion
  ========================================
    `);
  });
});