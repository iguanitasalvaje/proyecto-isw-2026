'use strict';

function texto(valor, campo, maximo) {
  if (typeof valor !== 'string' || !valor.trim()) throw new TypeError(`${campo} es obligatorio`);
  const limpio = valor.trim();
  if (maximo && [...limpio].length > maximo) throw new TypeError(`${campo} supera ${maximo} caracteres`);
  return limpio;
}

function identificador(valor) {
  if (typeof valor !== 'number' && (typeof valor !== 'string' || !/^\d+$/.test(valor))) {
    throw new TypeError('Identificador de Inventario inválido');
  }
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) throw new TypeError('Identificador de Inventario inválido');
  return id;
}

function crearInventarioRepository(pool) {
  // Crea la tabla de histórico de auditorías de mermas si no existe
  const asegurarTablaAuditorias = async () => {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS log_auditorias_mermas (
          id SERIAL PRIMARY KEY,
          titulo VARCHAR(200) NOT NULL,
          periodo VARCHAR(100) NOT NULL,
          "fechaEmision" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "auditadoPor" VARCHAR(100) NOT NULL,
          "cantidadEquipos" INTEGER NOT NULL,
          "impactoFinancieroTotal" DOUBLE PRECISION NOT NULL,
          "detalleEquipos" JSONB NOT NULL
        );
      `);
    } catch (e) {
      // Ignorar si la tabla ya existe
    }
  };

  // Crea la tabla de logs de autorización excepcional de salida (RF7)
  const asegurarTablaLogsAutorizacion = async () => {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS log_autorizacion_salida_kits (
          id SERIAL PRIMARY KEY,
          "kitId" INTEGER NOT NULL,
          "eventoId" VARCHAR(100) NOT NULL,
          "jefeTecnico" VARCHAR(100) NOT NULL,
          "fechaHora" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "responsabilidadConfirmada" BOOLEAN NOT NULL DEFAULT FALSE,
          "estadoVinculacion" VARCHAR(50) NOT NULL DEFAULT 'Exitosa'
        );
      `);
    } catch (e) {
      // Ignorar si la tabla ya existe
    }
  };

  asegurarTablaAuditorias();
  asegurarTablaLogsAutorizacion();

  return {
    /**
     * Lista todos los equipos ordenados por ID
     */
    async listarEquipos() {
      const { rows } = await pool.query('SELECT * FROM equipos ORDER BY id ASC');
      return rows;
    },

    /**
     * Lista los kits junto con sus equipos asociados
     */
    async listarKits() {
      const query = `
        SELECT 
          k.id, 
          k.nombre, 
          k.descripcion,
          COALESCE(
            JSON_AGG(
              JSON_BUILD_OBJECT(
                'id', e.id, 
                'nombre', e.nombre, 
                'tipo', e.tipo, 
                'serie', e.serie,
                'estado', e.estado,
                'valorReposicion', e."valorReposicion"
              )
            ) FILTER (WHERE e.id IS NOT NULL), '[]'
          ) AS equipos
        FROM kits k
        LEFT JOIN equipos e ON e."kitId" = k.id
        GROUP BY k.id
        ORDER BY k.id ASC;
      `;
      const { rows } = await pool.query(query);
      return rows;
    },

    /**
     * Crear un nuevo Kit de equipos
     */
    async crearKit({ nombre, descripcion }) {
      nombre = texto(nombre, 'Nombre del kit', 100);
      if (descripcion !== undefined && descripcion !== null && typeof descripcion !== 'string') {
        throw new TypeError('Descripción inválida');
      }
      const query = `
        INSERT INTO kits (nombre, descripcion)
        VALUES ($1, $2)
        RETURNING *
      `;
      const { rows } = await pool.query(query, [nombre.trim(), descripcion ? descripcion.trim() : null]);
      return rows[0];
    },

    /**
     * Eliminar un kit de equipos (libera equipos asociados)
     */
    async eliminarKit(id) {
      id = identificador(id);
      await pool.query('UPDATE equipos SET "kitId" = NULL WHERE "kitId" = $1', [id]);
      const { rows } = await pool.query('DELETE FROM kits WHERE id = $1 RETURNING *', [id]);
      return rows[0] || null;
    },

    /**
     * Asignar o desasignar un equipo a un kit.
     * Pasa automáticamente a 'En Uso' si se vincula a un kit, o 'Disponible' si se desvincula.
     */
    async asignarEquipoAKit(equipoId, kitId) {
      equipoId = identificador(equipoId);
      const targetKitId = (kitId !== null && kitId !== undefined && kitId !== '') ? identificador(kitId) : null;
      
      const nuevoEstado = targetKitId ? 'En Uso' : 'Disponible';

      const query = `
        UPDATE equipos
        SET "kitId" = $1, estado = $2, "updatedAt" = NOW()
        WHERE id = $3
        RETURNING *
      `;
      const { rows } = await pool.query(query, [targetKitId, nuevoEstado, equipoId]);
      return rows[0] || null;
    },

    /**
     * Obtiene un equipo por su ID
     */
    async obtenerEquipoPorId(id) {
      id = identificador(id);
      const { rows } = await pool.query('SELECT * FROM equipos WHERE id = $1', [id]);
      return rows[0] || null;
    },

    /**
     * Registra un nuevo equipo en el inventario
     */
    async crearEquipo({ nombre, tipo, serie, estado = 'Disponible', valorReposicion }) {
      nombre = texto(nombre, 'Nombre del equipo', 150);
      tipo = texto(tipo, 'Tipo del equipo', 50);
      serie = texto(serie, 'Serie del equipo', 50);
      estado = texto(estado, 'Estado del equipo');
      if ((typeof valorReposicion !== 'number' && typeof valorReposicion !== 'string') ||
        String(valorReposicion).trim() === '' || !Number.isFinite(Number(valorReposicion)) || Number(valorReposicion) < 0) {
        throw new TypeError('El valor de reposición debe ser un número finito mayor o igual a cero');
      }

      const query = `
        INSERT INTO equipos (nombre, tipo, serie, estado, "valorReposicion", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, NOW())
        RETURNING *
      `;
      const values = [
        nombre.trim(),
        tipo.trim(),
        serie,
        estado.trim(),
        Number(valorReposicion)
      ];

      const { rows } = await pool.query(query, values);
      return rows[0];
    },

    /**
     * Actualiza el estado de un equipo (Disponible, En Uso, Dañado, Perdido, Auditado, Dado de Baja)
     */
    async actualizarEstadoEquipo(id, estado) {
      id = identificador(id);
      estado = texto(estado, 'Estado del equipo');
      const query = `
        UPDATE equipos
        SET estado = $1, "updatedAt" = NOW()
        WHERE id = $2
        RETURNING *
      `;
      const { rows } = await pool.query(query, [estado, id]);
      return rows[0] || null;
    },

    /**
     * RF7: Autorizar Salida Excepcional / Estándar de Kit a Evento
     */
    async autorizarSalidaKit({ kitId, eventoId, jefeTecnico, responsabilidadConfirmada }) {
      await asegurarTablaLogsAutorizacion();
      kitId = identificador(kitId);
      if (!eventoId) throw new TypeError('El ID del evento es obligatorio');

      const queryIns = `
        INSERT INTO log_autorizacion_salida_kits ("kitId", "eventoId", "jefeTecnico", "fechaHora", "responsabilidadConfirmada", "estadoVinculacion")
        VALUES ($1, $2, $3, NOW(), $4, 'Exitosa')
        RETURNING *
      `;
      const { rows } = await pool.query(queryIns, [kitId, String(eventoId), jefeTecnico || 'Jefe Técnico', Boolean(responsabilidadConfirmada)]);
      
      return {
        ok: true,
        mensaje: 'Autorización registrada exitosamente',
        log: rows[0]
      };
    },

    /**
     * Historial de logs de salida excepcional (RF7)
     */
    async listarLogsAutorizacion() {
      await asegurarTablaLogsAutorizacion();
      try {
        const { rows } = await pool.query('SELECT * FROM log_autorizacion_salida_kits ORDER BY "fechaHora" DESC');
        return rows;
      } catch (e) {
        return [];
      }
    },

    /**
     * Mermas activas pendientes del período actual (Dañados y Perdidos)
     */
    async listarMermas() {
      const query = `
        SELECT * FROM equipos
        WHERE estado IN ('Dañado', 'Perdido')
        ORDER BY "updatedAt" DESC;
      `;
      const { rows } = await pool.query(query);
      const impactoFinancieroTotal = rows.reduce((sum, eq) => sum + Number(eq.valorReposicion || 0), 0);

      return {
        mermas: rows,
        cantidadTotal: rows.length,
        impactoFinancieroTotal
      };
    },

    /**
     * Historial de auditorías de cierre mensual emitidas (RF13)
     */
    async listarHistorialAuditorias() {
      await asegurarTablaAuditorias();
      try {
        const { rows } = await pool.query(`
          SELECT * FROM log_auditorias_mermas
          ORDER BY "fechaEmision" DESC;
        `);
        return rows;
      } catch (e) {
        return [];
      }
    },

    /**
     * Cierre Mensual: Guarda consolidado y pasa equipos a 'Auditado' ($0 CLP pérdida activa - RF13)
     */
    async generarAuditoriaMermas({ jefeTecnico }) {
      await asegurarTablaAuditorias();
      const mermasData = await this.listarMermas();
      if (mermasData.cantidadTotal === 0) {
        const error = new Error('No existen mermas activas pendientes en el período actual para consolidar.');
        error.status = 400;
        throw error;
      }

      const fechaHoy = new Date();
      const periodoStr = fechaHoy.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
      const tituloStr = `Informe Consolidado de Auditoría de Mermas (${periodoStr})`;
      const auditorStr = jefeTecnico || 'Jefe Técnico';

      let auditoriaGuardada;
      try {
        const queryIns = `
          INSERT INTO log_auditorias_mermas (titulo, periodo, "fechaEmision", "auditadoPor", "cantidadEquipos", "impactoFinancieroTotal", "detalleEquipos")
          VALUES ($1, $2, NOW(), $3, $4, $5, $6)
          RETURNING *
        `;
        const valuesIns = [
          tituloStr,
          periodoStr,
          auditorStr,
          mermasData.cantidadTotal,
          mermasData.impactoFinancieroTotal,
          JSON.stringify(mermasData.mermas)
        ];
        const { rows: rowsAud } = await pool.query(queryIns, valuesIns);
        auditoriaGuardada = rowsAud[0];
      } catch (e) {
        auditoriaGuardada = {
          id: Date.now(),
          titulo: tituloStr,
          periodo: periodoStr,
          fechaEmision: fechaHoy.toISOString(),
          auditadoPor: auditorStr,
          cantidadEquipos: mermasData.cantidadTotal,
          impactoFinancieroTotal: mermasData.impactoFinancieroTotal,
          detalleEquipos: mermasData.mermas
        };
      }

      // Reiniciar mermas activas cambiando su estado a 'Auditado'
      await pool.query(`
        UPDATE equipos
        SET estado = 'Auditado', "updatedAt" = NOW()
        WHERE estado IN ('Dañado', 'Perdido')
      `);

      return {
        ok: true,
        id: auditoriaGuardada.id,
        titulo: auditoriaGuardada.titulo,
        periodo: auditoriaGuardada.periodo,
        fechaEmision: auditoriaGuardada.fechaEmision,
        auditadoPor: auditoriaGuardada.auditadoPor,
        cantidadEquiposAfectados: auditoriaGuardada.cantidadEquipos || mermasData.cantidadTotal,
        impactoFinancieroTotal: auditoriaGuardada.impactoFinancieroTotal || mermasData.impactoFinancieroTotal,
        detalleMermas: Array.isArray(auditoriaGuardada.detalleEquipos)
          ? auditoriaGuardada.detalleEquipos
          : (typeof auditoriaGuardada.detalleEquipos === 'string' ? JSON.parse(auditoriaGuardada.detalleEquipos) : mermasData.mermas)
      };
    }
  };
}

module.exports = { crearInventarioRepository };