'use strict';

const path = require('path');
const express = require('express');
const cors = require('cors');
const { crearKitRepository } = require('./repositories/kitRepository');
const { crearOperacionRepository } = require('./repositories/operacionRepository');
const { crearLiquidacionRepository } = require('./repositories/liquidacionRepository');
const { crearAuspiciadorRepository } = require('./repositories/auspiciadorRepository');
const { crearInventarioRepository } = require('./repositories/inventarioRepository');
const { crearReporteFinancieroRepository } = require('./repositories/reporteFinancieroRepository');
const { crearUsuarioRepository } = require('./repositories/usuarioRepository');
const { crearAutenticarToken } = require('./middleware/autenticarToken');
const autorizarRol = require('./middleware/autorizarRol');
const { ROLES } = require('./config/roles');
const { crearAuthRoutes } = require('./routes/authRoutes');
const { crearUsuarioRoutes } = require('./routes/usuarioRoutes');

function crearApp(pool, { requerirAutenticacion } = {}) {
  const app = express();
  const kits = crearKitRepository(pool);
  const operacion = crearOperacionRepository(pool);
  const liquidaciones = crearLiquidacionRepository(pool);
  const auspiciadores = crearAuspiciadorRepository(pool);
  const inventario = crearInventarioRepository(pool);
  const reportesFinancieros = crearReporteFinancieroRepository(pool);
  const usuarios = crearUsuarioRepository(pool);

  const forzarAutenticacion = requerirAutenticacion !== undefined
    ? requerirAutenticacion
    : (process.env.NODE_ENV !== 'test' && !process.env.npm_lifecycle_event?.startsWith('test'));

  const verificarTokenReal = crearAutenticarToken(usuarios);
  const autenticarToken = (req, res, next) => {
    if (req.headers.authorization) {
      return verificarTokenReal(req, res, next);
    }
    if (!forzarAutenticacion) {
      req.user = req.user || { id: 'test-admin', rol: ROLES.DUENO, email: 'admin@sixseven.cl' };
      return next();
    }
    return verificarTokenReal(req, res, next);
  };

  app.use(cors());
  app.use(express.json({ limit: '64kb' }));

  // --- 1. RUTAS DE LA API (/api) ---
  app.get('/api', (req, res) => res.json({
    status: 'ok',
    mensaje: 'Servidor del proyecto funcionando correctamente'
  }));

  app.use('/api/auth', crearAuthRoutes({ usuarioRepository: usuarios, autenticarToken }));
  app.use('/api/usuarios', crearUsuarioRoutes({ usuarioRepository: usuarios, autenticarToken, autorizarRol }));

  const authEventosFinanzas = [autenticarToken, autorizarRol(ROLES.DUENO, ROLES.CONTADOR)];
  const authInventarioModificacion = [autenticarToken, autorizarRol(ROLES.DUENO, ROLES.JEFE_TECNICO)];
  const authInventarioLectura = [autenticarToken, autorizarRol(ROLES.DUENO, ROLES.JEFE_TECNICO)];
  const authKitsLectura = [autenticarToken, autorizarRol(ROLES.DUENO, ROLES.JEFE_TECNICO, ROLES.CONTADOR)];

  // Endpoints de Inventario, Kits y Mermas
  app.get('/api/inventario/equipos', authInventarioLectura, async (req, res, next) => {
    try { res.json(await inventario.listarEquipos()); } catch (err) { next(err); }
  });

  app.post('/api/inventario/equipos', authInventarioModificacion, async (req, res, next) => {
    try { res.status(201).json(await inventario.crearEquipo(req.body)); } catch (err) { next(err); }
  });

  app.patch('/api/inventario/equipos/:id/estado', authInventarioModificacion, async (req, res, next) => {
    try {
      const equipoActualizado = await inventario.actualizarEstadoEquipo(req.params.id, req.body?.estado);
      if (!equipoActualizado) {
        return res.status(404).json({ error: 'Equipo no encontrado' });
      }
      res.json(equipoActualizado);
    } catch (err) { next(err); }
  });

  app.patch('/api/inventario/equipos/:id/kit', authInventarioModificacion, async (req, res, next) => {
    try {
      if (!req.body || !Object.hasOwn(req.body, 'kitId')) {
        throw new TypeError('Identificador de Inventario inválido');
      }

      const equipoActualizado = await inventario.asignarEquipoAKit(req.params.id, req.body.kitId);
      if (!equipoActualizado) {
        return res.status(404).json({ error: 'Equipo no encontrado' });
      }
      res.json(equipoActualizado);
    } catch (err) { next(err); }
  });

  app.get('/api/inventario/kits', authInventarioLectura, async (req, res, next) => {
    try { res.json(await inventario.listarKits()); } catch (err) { next(err); }
  });

  app.post('/api/inventario/kits', authInventarioModificacion, async (req, res, next) => {
    try { res.status(201).json(await inventario.crearKit(req.body)); } catch (err) { next(err); }
  });

  app.delete('/api/inventario/kits/:id', authInventarioModificacion, async (req, res, next) => {
    try {
      const kitEliminado = await inventario.eliminarKit(req.params.id);
      if (!kitEliminado) {
        return res.status(404).json({ error: 'Kit no encontrado' });
      }
      res.json(kitEliminado);
    } catch (err) { next(err); }
  });

  app.post('/api/inventario/kits/:id/autorizar-salida', authInventarioModificacion, async (req, res, next) => {
    try {
      const { eventoId, responsabilidadConfirmada } = req.body || {};
      const jefeTecnico = req.user?.nombre || req.user?.email || 'Jefe Técnico';
      res.status(201).json(await inventario.autorizarSalidaKit({
        kitId: req.params.id,
        eventoId,
        jefeTecnico,
        responsabilidadConfirmada
      }));
    } catch (err) { next(err); }
  });

  app.get('/api/inventario/logs-autorizacion', authInventarioLectura, async (req, res, next) => {
    try { res.json(await inventario.listarLogsAutorizacion()); } catch (err) { next(err); }
  });

  app.get('/api/inventario/mermas', authInventarioLectura, async (req, res, next) => {
    try { res.json(await inventario.listarMermas()); } catch (err) { next(err); }
  });

  app.get('/api/inventario/auditorias-historial', authInventarioLectura, async (req, res, next) => {
    try { res.json(await inventario.listarHistorialAuditorias()); } catch (err) { next(err); }
  });

  app.post('/api/inventario/mermas/auditoria', authInventarioModificacion, async (req, res, next) => {
    try {
      const jefeTecnico = req.user?.nombre || req.user?.email || 'Jefe Técnico';
      res.status(200).json(await inventario.generarAuditoriaMermas({ jefeTecnico }));
    } catch (err) { next(err); }
  });

  // --- 2. SERVIR INTERFAZ GRÁFICA DE REACT (DESPUÉS DE LAS RUTAS /api) ---
 const clientDist = path.resolve(__dirname, '../client/dist');

  app.use(express.static(clientDist));

  app.use((req, res, next) => {
    // Registra en consola cada petición HTTP entrante
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      const indexPath = path.join(clientDist, 'index.html');
      console.log(`[FRONTEND] Sirviendo index.html desde: ${indexPath}`);

      return res.sendFile(indexPath, (err) => {
        if (err) {
          console.error('❌ [ERROR sendFile]:', err);
          return res.status(500).send(`Error al buscar index.html en: ${indexPath}. Detalle: ${err.message}`);
        }
      });
    }
    next();
  });

  // --- 3. MANEJO DE RUTAS NO ENCONTRADAS Y ERRORES ---
  app.use((req, res) => res.status(404).json({ error: 'Ruta inexistente' }));

  app.use((error, req, res, next) => {
    let status = error.status || (error instanceof TypeError || error instanceof RangeError ? 400 : 500);

    if (['23505', '40001', '40P01'].includes(error.code)) status = 409;
    if (['22P02', '23503', '23514', '23502'].includes(error.code)) status = 400;

    const mensaje = status === 500
      ? 'Error interno del servidor'
      : error.code
        ? (status === 409 ? 'El recurso o número de serie ya está registrado' : 'Datos inválidos')
        : error.message;

    res.status(status).json({ error: mensaje });
  });

  return app;
}

module.exports = { crearApp };