// backend/index.js - Versión con PostgreSQL para Render
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ============================================
// CONEXIÓN A POSTGRESQL EN RENDER
// ============================================
// Render te da esta URL automáticamente como variable de entorno
// Conexión a PostgreSQL (funciona tanto en local como en Render)
// Conexión a PostgreSQL
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'pulperia',
  user: 'postgres',
  password: '1234',
});

// Crear tablas si no existen (al iniciar)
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
// ENDPOINTS
// ============================================

app.get('/', (req, res) => {
  res.json({
    mensaje: '🏪 API de la Pulpería "La Bendición"',
    estado: 'corriendo dentro de un contenedor Docker',
    base_datos: 'PostgreSQL en Render',
    tecnologias: ['Express', 'Docker', 'PostgreSQL', 'Render']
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
      plataforma: 'Render.com - Docker Container',
      base_datos: 'PostgreSQL (Render)',
      node_version: process.version
    }
  });
});

// Iniciar servidor
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`
  ========================================
  🏪 Pulpería API - Demo de Contenedores
  ========================================
  Servidor corriendo en: http://localhost:${PORT}
  Base de datos: PostgreSQL en Render ✅
  Estado: Listo para la exposicion
  ========================================
    `);
  });
});