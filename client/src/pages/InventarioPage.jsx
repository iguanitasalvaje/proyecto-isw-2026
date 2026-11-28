import { useState, useEffect } from 'react';
import { api } from '../services/api';

function AlertIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.3 2.9a2 2 0 0 1 3.4 0l8.1 14a2 2 0 0 1-1.7 3H3.9a2 2 0 0 1-1.7-3z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  );
}

function BoltIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z" />
    </svg>
  );
}

function CheckIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12 4 4L19 7" />
    </svg>
  );
}

function CloseIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function FileIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h8" />
    </svg>
  );
}

function PrinterIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M6 14h12v8H6z" />
    </svg>
  );
}

function TrashIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" />
    </svg>
  );
}

function EyeIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

async function consultarInventario(signal) {
  const [equipos, kits, mermasData, historialAuditorias] = await Promise.all([
    api('/inventario/equipos', { signal }).catch(() => []),
    api('/inventario/kits', { signal }).catch(() => []),
    api('/inventario/mermas', { signal }).catch(() => ({ mermas: [], impactoFinancieroTotal: 0, cantidadTotal: 0 })),
    api('/inventario/auditorias-historial', { signal }).catch(() => [])
  ]);
  return { equipos, kits, mermasData, historialAuditorias };
}

export default function InventarioPage() {
  const [tabActiva, setTabActiva] = useState('equipos');
  const [equipos, setEquipos] = useState([]);
  const [kits, setKits] = useState([]);
  const [mermasData, setMermasData] = useState({ mermas: [], impactoFinancieroTotal: 0, cantidadTotal: 0 });
  const [historialAuditorias, setHistorialAuditorias] = useState([]);
  const [cargandoInventario, setCargandoInventario] = useState(true);
  const [errorInventario, setErrorInventario] = useState(null);

  // Estados para Modal Nuevo Equipo (RF9)
  const [mostrarModalEquipo, setMostrarModalEquipo] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoTipo, setNuevoTipo] = useState('Cámara');
  const [nuevaSerie, setNuevaSerie] = useState('');
  const [nuevoValor, setNuevoValor] = useState('');

  // Estados para Modal Nuevo Kit (RF7)
  const [mostrarModalKit, setMostrarModalKit] = useState(false);
  const [nombreKit, setNombreKit] = useState('');
  const [descripcionKit, setDescripcionKit] = useState('');

  // Estados para Modal Salida de Kit Excepcional / Estándar (RF7)
  const [mostrarModalAutorizacion, setMostrarModalAutorizacion] = useState(false);
  const [kitSeleccionadoAutorizar, setKitSeleccionadoAutorizar] = useState(null);
  const [eventoIdAutorizar, setEventoIdAutorizar] = useState('101');
  const [confirmadoResponsabilidad, setConfirmadoResponsabilidad] = useState(false);
  const [procesandoAutorizacion, setProcesandoAutorizacion] = useState(false);
  const [resultadoAutorizacion, setResultadoAutorizacion] = useState(null);

  // Estados para Modal Reporte de Auditoría de Mermas (RF13)
  const [mostrarModalAuditoria, setMostrarModalAuditoria] = useState(false);
  const [datosAuditoria, setDatosAuditoria] = useState(null);
  const [generandoAuditoria, setGenerandoAuditoria] = useState(false);

  // 1. Cargar datos desde la base de datos (PostgreSQL)
  const cargarDatos = async () => {
    try {
      setCargandoInventario(true);
      const { equipos: dataEquipos, kits: dataKits, mermasData: dataMermas, historialAuditorias: dataHist } = await consultarInventario();

      setEquipos(Array.isArray(dataEquipos) ? dataEquipos : []);
      setKits(Array.isArray(dataKits) ? dataKits : []);
      setMermasData(dataMermas || { mermas: [], impactoFinancieroTotal: 0, cantidadTotal: 0 });
      setHistorialAuditorias(Array.isArray(dataHist) ? dataHist : []);
      setErrorInventario(null);
    } catch (err) {
      setErrorInventario(err.message);
    } finally {
      setCargandoInventario(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    consultarInventario(controller.signal)
      .then(({ equipos, kits, mermasData, historialAuditorias }) => {
        setEquipos(Array.isArray(equipos) ? equipos : []);
        setKits(Array.isArray(kits) ? kits : []);
        setMermasData(mermasData || { mermas: [], impactoFinancieroTotal: 0, cantidadTotal: 0 });
        setHistorialAuditorias(Array.isArray(historialAuditorias) ? historialAuditorias : []);
        setErrorInventario(null);
      })
      .catch(err => {
        if (err.name !== 'AbortError') setErrorInventario(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargandoInventario(false);
      });
    return () => controller.abort();
  }, []);

  // 2. Guardar nuevo equipo en el Backend (RF9)
  const handleGuardarEquipo = async (e) => {
    e.preventDefault();
    if (!nuevoNombre.trim() || !nuevaSerie.trim()) {
      alert('Advertencia: Nombre del equipo y Número de Serie son obligatorios.');
      return;
    }
    const valNum = Number(nuevoValor);
    if (isNaN(valNum) || valNum < 0) {
      alert('Advertencia: El valor de reposición debe ser un número mayor o igual a cero.');
      return;
    }

    try {
      await api('/inventario/equipos', {
        method: 'POST',
        body: {
          nombre: nuevoNombre.trim(),
          tipo: nuevoTipo,
          serie: nuevaSerie.trim(),
          estado: 'Disponible',
          valorReposicion: valNum,
        },
      });

      setMostrarModalEquipo(false);
      setNuevoNombre('');
      setNuevaSerie('');
      setNuevoValor('');
      setNuevoTipo('Cámara');
      await cargarDatos();
    } catch (err) {
      alert(`Advertencia: ${err.message || 'Error al guardar el equipo'}`);
    }
  };

  // 3. Guardar Kit de Equipos (RF7)
  const handleGuardarKit = async (e) => {
    e.preventDefault();
    if (!nombreKit.trim()) {
      alert('Advertencia: El nombre del kit es obligatorio.');
      return;
    }

    try {
      await api('/inventario/kits', {
        method: 'POST',
        body: {
          nombre: nombreKit.trim(),
          descripcion: descripcionKit ? descripcionKit.trim() : null,
        },
      });

      setMostrarModalKit(false);
      setNombreKit('');
      setDescripcionKit('');
      await cargarDatos();
    } catch (err) {
      alert(`Advertencia: ${err.message || 'Error al guardar el kit'}`);
    }
  };

  // 4. Eliminar Kit de Bodega (RF7)
  const handleEliminarKit = async (id, nombre) => {
    if (!window.confirm(`¿Está seguro de eliminar el kit "${nombre}"? Los equipos vinculados quedarán liberados.`)) return;
    try {
      await api(`/inventario/kits/${id}`, { method: 'DELETE' });
      await cargarDatos();
    } catch (err) {
      alert(`Advertencia: ${err.message || 'No se pudo eliminar el kit'}`);
    }
  };

  // 5. Cambiar estado de un equipo (RF9 / RF13)
  const handleDarDeBaja = async (id) => {
    if (!window.confirm('¿Está seguro de cambiar el estado a Dado de Baja?')) return;
    try {
      await api(`/inventario/equipos/${id}/estado`, {
        method: 'PATCH',
        body: { estado: 'Dado de Baja' },
      });
      await cargarDatos();
    } catch (err) {
      alert(`Advertencia: ${err.message}`);
    }
  };

  const handleCambiarEstado = async (id, nuevoEstado) => {
    try {
      await api(`/inventario/equipos/${id}/estado`, {
        method: 'PATCH',
        body: { estado: nuevoEstado },
      });
      await cargarDatos();
    } catch (err) {
      alert(`Advertencia: ${err.message}`);
    }
  };

  // 6. Asignar o desvincular equipo a un kit (RF7)
  const handleAsignarKit = async (equipoId, kitId) => {
    try {
      await api(`/inventario/equipos/${equipoId}/kit`, {
        method: 'PATCH',
        body: { kitId: kitId ? Number(kitId) : null },
      });
      await cargarDatos();
    } catch (err) {
      alert(`Advertencia: ${err.message}`);
    }
  };

  // 7. Autorizar Salida de Kit Excepcional / Estándar (RF7)
  const handleAbrirAutorizacionKit = (kit) => {
    setKitSeleccionadoAutorizar(kit);
    setEventoIdAutorizar('101');
    setConfirmadoResponsabilidad(false);
    setResultadoAutorizacion(null);
    setMostrarModalAutorizacion(true);
  };

  const handleEjecutarAutorizacionSalida = async (e) => {
    e.preventDefault();
    if (!kitSeleccionadoAutorizar) return;

    const equiposKit = kitSeleccionadoAutorizar.equipos || [];
    const tieneDanados = equiposKit.some((eq) => ['Dañado', 'Perdido'].includes(eq.estado));
    const esIncompleto = equiposKit.length < 2 || tieneDanados;

    if (esIncompleto && !confirmadoResponsabilidad) {
      alert('Advertencia: Debe aceptar la confirmación de responsabilidad explícita.');
      return;
    }

    try {
      setProcesandoAutorizacion(true);
      const res = await api(`/inventario/kits/${kitSeleccionadoAutorizar.id}/autorizar-salida`, {
        method: 'POST',
        body: {
          eventoId: eventoIdAutorizar,
          responsabilidadConfirmada: true,
        },
      });

      setResultadoAutorizacion(res);
      await cargarDatos();
    } catch (err) {
      alert(`Advertencia: ${err.message || 'No se pudo procesar la salida'}`);
    } finally {
      setProcesandoAutorizacion(false);
    }
  };

  // 8. Cierre Mensual: Emitir Auditoría de Mermas (Reinicia a $0 CLP - RF13)
  const handleGenerarInformeAuditoria = async () => {
    try {
      setGenerandoAuditoria(true);
      const res = await api('/inventario/mermas/auditoria', { method: 'POST' });
      setDatosAuditoria(res);
      setMostrarModalAuditoria(true);
      await cargarDatos();
    } catch (err) {
      alert(`Advertencia: ${err.message || 'No se pudo generar el informe de auditoría'}`);
    } finally {
      setGenerandoAuditoria(false);
    }
  };

  // 9. Abrir un consolidado histórico guardado
  const handleVerAuditoriaHistorica = (auditoria) => {
    const detalle = Array.isArray(auditoria.detalleEquipos)
      ? auditoria.detalleEquipos
      : (typeof auditoria.detalleEquipos === 'string' ? JSON.parse(auditoria.detalleEquipos) : []);

    setDatosAuditoria({
      titulo: auditoria.titulo,
      periodo: auditoria.periodo,
      fechaEmision: auditoria.fechaEmision,
      auditadoPor: auditoria.auditadoPor,
      cantidadEquiposAfectados: auditoria.cantidadEquipos,
      impactoFinancieroTotal: auditoria.impactoFinancieroTotal,
      detalleMermas: detalle
    });
    setMostrarModalAuditoria(true);
  };

  const mermasPendientes = equipos.filter((e) => ['Dañado', 'Perdido'].includes(e.estado));
  const perdidaTotalCalculada = mermasPendientes.reduce((total, e) => total + (Number(e.valorReposicion) || 0), 0);

  const obtenerClasesBadge = (estado) => {
    switch (estado) {
      case 'Disponible': return 'text-[#4ade80] bg-[#4ade80]/10 border border-[#4ade80]/25';
      case 'En Uso': return 'text-[#3b82f6] bg-[#3b82f6]/10 border border-[#3b82f6]/25';
      case 'En Mantenimiento': return 'text-[#38bdf8] bg-[#38bdf8]/10 border border-[#38bdf8]/25';
      case 'Dañado': return 'text-[#fbbf24] bg-[#fbbf24]/10 border border-[#fbbf24]/25';
      case 'Perdido': return 'text-[#f87171] bg-[#f87171]/10 border border-[#f87171]/25';
      case 'Auditado':
      case 'Dado de Baja': return 'text-[#64748b] bg-[#1e293b] border border-[#334155]';
      default: return 'text-[#94a3b8] bg-[#1e293b]';
    }
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-[#f8fafc] p-8 font-sans box-border">

      {/* Reglas CSS para Impresión limpia a 1 página PDF */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #area-impresion-auditoria, #area-impresion-auditoria * {
            visibility: visible !important;
          }
          #area-impresion-auditoria {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            background: #ffffff !important;
            color: #000000 !important;
            padding: 32px !important;
            margin: 0 !important;
            box-shadow: none !important;
            border: none !important;
            z-index: 999999 !important;
          }
          #area-impresion-auditoria h2, #area-impresion-auditoria h3, #area-impresion-auditoria h4, #area-impresion-auditoria p, #area-impresion-auditoria span, #area-impresion-auditoria td, #area-impresion-auditoria th {
            color: #000000 !important;
          }
          #area-impresion-auditoria table {
            border: 1px solid #000000 !important;
          }
          #area-impresion-auditoria th, #area-impresion-auditoria td {
            border-bottom: 1px solid #cccccc !important;
          }
          .no-imprimir {
            display: none !important;
          }
        }
      `}</style>

      {/* Encabezado Principal */}
      <div className="flex justify-between items-center border-b border-[#1e293b] pb-6">
        <div>
          <h1 className="text-[30px] font-bold text-[#f8fafc] m-0 tracking-tight">Inventario Técnico</h1>
          <p className="text-[14px] font-normal text-[#94a3b8] mt-1.5">
            Módulo de Administración de Bodega · Jefe Técnico ({equipos.length} equipos registrados · {kits.length} kits configurados)
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => { setTabActiva('kits'); setMostrarModalKit(true); }}
            className="px-4 py-2.5 bg-[#2563eb] text-[#f8fafc] border-none rounded-lg cursor-pointer font-semibold text-[13px] hover:bg-[#1d4ed8] transition-colors shadow-lg"
          >
            + Nuevo Kit de equipos (RF7)
          </button>
          <button
            onClick={() => setMostrarModalEquipo(true)}
            className="px-4 py-2.5 bg-[#0f172a] text-[#f8fafc] border border-[#334155] rounded-lg cursor-pointer font-semibold text-[13px] hover:bg-[#1e293b] transition-colors"
          >
            + Nuevo Equipo (RF9)
          </button>
        </div>
      </div>

      {/* Tarjetas de Métricas de Bodega */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 my-7">
        <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5">
          <span className="text-[11px] uppercase text-[#64748b] font-bold tracking-wider">Equipos Disponibles</span>
          <p className="text-[30px] font-bold text-[#4ade80] mt-2.5 mb-0">
            {equipos.filter((e) => e.estado === 'Disponible').length}
          </p>
        </div>
        <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5">
          <span className="text-[11px] uppercase text-[#64748b] font-bold tracking-wider">En Uso Operativo</span>
          <p className="text-[30px] font-bold text-[#3b82f6] mt-2.5 mb-0">
            {equipos.filter((e) => e.estado === 'En Uso').length}
          </p>
        </div>
        <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5">
          <span className="text-[11px] uppercase text-[#64748b] font-bold tracking-wider">Mermas Pendientes</span>
          <p className="text-[30px] font-bold text-[#fbbf24] mt-2.5 mb-0">
            {mermasPendientes.length}
          </p>
        </div>
        <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5">
          <span className="text-[11px] uppercase text-[#64748b] font-bold tracking-wider">Pérdida Período Actual</span>
          <p className="text-[26px] font-bold text-[#f87171] mt-2.5 mb-0">
            ${perdidaTotalCalculada.toLocaleString('es-CL')} <span className="text-xs text-[#94a3b8]">CLP</span>
          </p>
        </div>
      </div>

      {/* Navegación por Pestañas */}
      <div className="flex gap-2 mb-6 border-b border-[#1e293b] pb-3 overflow-x-auto">
        {[
          { id: 'equipos', label: 'Todos los Equipos — RF9' },
          { id: 'kits', label: 'Kits & Salida Excepcional — RF7' },
          { id: 'bajas', label: `Mermas & Auditoría (${mermasPendientes.length} pend.) — RF13` },
        ].map((tab) => {
          const activo = tabActiva === tab.id;
          let clasesTab = 'px-4 py-2.5 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors border ';
          if (activo) {
            clasesTab += tab.id === 'bajas'
              ? 'bg-[#f87171]/20 text-[#f87171] border-[#f87171]'
              : 'bg-[#2563eb] text-[#f8fafc] border-[#2563eb]';
          } else {
            clasesTab += 'bg-[#0f172a] text-[#94a3b8] border-transparent hover:text-[#f8fafc] hover:bg-[#1e293b]';
          }
          return (
            <button key={tab.id} onClick={() => setTabActiva(tab.id)} className={clasesTab}>
              {tab.label}
            </button>
          );
        })}
      </div>

      {cargandoInventario && <p className="text-[#94a3b8]">Sincronizando con PostgreSQL...</p>}
      {errorInventario && (
        <p role="alert" className="flex items-center gap-2 text-[#f87171]">
          <AlertIcon />
          Error de conexión: {errorInventario}
        </p>
      )}

      {/* PESTAÑA 1: TODOS LOS EQUIPOS (RF9) */}
      {!cargandoInventario && !errorInventario && tabActiva === 'equipos' && (
        <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden shadow-xl">
          <div className="p-4 bg-[#0b1120] border-b border-[#1e293b] flex justify-between items-center">
            <h3 className="text-sm font-bold text-[#f8fafc] m-0 uppercase tracking-wider">Catálogo General de Equipos (RF9)</h3>
            <span className="text-xs text-[#94a3b8]">Restringido a administración de bodega</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead className="bg-[#0b1120] text-[#64748b] border-b border-[#1e293b]">
                <tr>
                  <th className="py-3.5 px-5 font-semibold">Equipo</th>
                  <th className="py-3.5 px-5 font-semibold">Categoría / Tipo</th>
                  <th className="py-3.5 px-5 font-semibold">Número de Serie</th>
                  <th className="py-3.5 px-5 font-semibold">Estado Operativo</th>
                  <th className="py-3.5 px-5 font-semibold">Kit Asignado (RF7/RF9)</th>
                  <th className="py-3.5 px-5 font-semibold">Valor Reposición (CLP)</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {equipos.filter((e) => !['Auditado', 'Dado de Baja'].includes(e.estado)).map((item) => (
                  <tr key={item.id} className="border-b border-[#1e293b] hover:bg-[#1e293b]/40 transition-colors">
                    <td className="py-3.5 px-5 font-medium text-[#f8fafc]">{item.nombre}</td>
                    <td className="py-3.5 px-5 text-[#94a3b8]">{item.tipo}</td>
                    <td className="py-3.5 px-5 text-[#38bdf8] font-mono">{item.serie || 'N/A'}</td>
                    <td className="py-3.5 px-5">
                      <select
                        value={item.estado}
                        onChange={(e) => handleCambiarEstado(item.id, e.target.value)}
                        className={`px-2.5 py-1 rounded-lg text-[12px] font-semibold bg-[#0b1120] text-[#f8fafc] cursor-pointer border border-[#334155] focus:outline-none focus:border-[#2563eb] ${obtenerClasesBadge(item.estado)}`}
                      >
                        <option value="Disponible" className="bg-[#0b1120] text-[#4ade80]">Disponible</option>
                        <option value="En Uso" className="bg-[#0b1120] text-[#3b82f6]">En Uso</option>
                        <option value="En Mantenimiento" className="bg-[#0b1120] text-[#38bdf8]">En Mantenimiento</option>
                        <option value="Dañado" className="bg-[#0b1120] text-[#fbbf24]">Dañado</option>
                        <option value="Perdido" className="bg-[#0b1120] text-[#f87171]">Perdido</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-5">
                      <select
                        value={item.kitId || ''}
                        onChange={(e) => handleAsignarKit(item.id, e.target.value)}
                        className="bg-[#0b1120] text-[#38bdf8] border border-[#334155] rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-[#2563eb]"
                      >
                        <option value="" className="bg-[#0b1120] text-[#94a3b8]">— Sin Kit —</option>
                        {kits.map((k) => (
                          <option key={k.id} value={k.id} className="bg-[#0b1120] text-[#f8fafc]">
                            {k.nombre}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-[#f8fafc]">
                      ${Number(item.valorReposicion || 0).toLocaleString('es-CL')}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        onClick={() => handleDarDeBaja(item.id)}
                        className="text-[#f87171] hover:text-[#ef4444] bg-transparent border border-[#f87171]/30 hover:border-[#f87171] px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer"
                      >
                        Dar de Baja
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: KITS DE BODEGA Y SALIDA EXCEPCIONAL (RF7) */}
      {!cargandoInventario && !errorInventario && tabActiva === 'kits' && (
        <div className="space-y-8">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#f8fafc] m-0">Kits de Equipos de Bodega (RF7)</h3>
                <p className="text-xs text-[#94a3b8] m-0">Agrupación lógica para terreno. Permite autorizar salidas excepcionales.</p>
              </div>
              <button
                onClick={() => setMostrarModalKit(true)}
                className="px-3 py-2 bg-[#2563eb] text-[#f8fafc] rounded-lg text-xs font-semibold hover:bg-[#1d4ed8]"
              >
                + Crear Nuevo Kit
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {kits.map((kit) => {
                const equiposKit = kit.equipos || [];
                const tieneDanados = equiposKit.some((e) => ['Dañado', 'Perdido'].includes(e.estado));
                const esIncompleto = equiposKit.length < 2 || tieneDanados;

                return (
                  <div key={kit.id} className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 flex flex-col justify-between hover:border-[#2563eb]/50 transition-colors">
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-bold text-[16px] text-[#f8fafc] m-0">{kit.nombre}</h4>
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border ${esIncompleto ? 'bg-[#fbbf24]/10 text-[#fbbf24] border-[#fbbf24]/30' : 'bg-[#4ade80]/10 text-[#4ade80] border-[#4ade80]/30'}`}>
                            {esIncompleto ? (
                              <span className="inline-flex items-center gap-1"><AlertIcon />Incompleto / Con Daños</span>
                            ) : (
                              <span className="inline-flex items-center gap-1"><CheckIcon />Kit Completo</span>
                            )}
                          </span>
                          <button
                            onClick={() => handleEliminarKit(kit.id, kit.nombre)}
                            className="text-[#f87171] hover:text-[#ef4444] bg-transparent border border-[#f87171]/20 hover:border-[#f87171] p-1 rounded-lg text-xs transition-colors cursor-pointer"
                            title="Eliminar Kit de Bodega"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </div>
                      <p className="text-[13px] text-[#94a3b8] mb-4 min-h-[36px] line-clamp-2">
                        {kit.descripcion || 'Sin descripción asignada.'}
                      </p>

                      <div className="border-t border-[#1e293b] pt-3 mt-2">
                        <span className="text-[11px] font-bold text-[#64748b] uppercase tracking-wider block mb-2">
                          Equipos Incluidos ({equiposKit.length}):
                        </span>
                        <div className="flex flex-wrap gap-1.5 mb-4 max-h-[100px] overflow-y-auto">
                          {equiposKit.length > 0 ? (
                            equiposKit.map((eq) => (
                              <span key={eq.id} className={`text-[11px] px-2 py-1 rounded-lg border ${obtenerClasesBadge(eq.estado)}`}>
                                {eq.nombre} ({eq.estado})
                              </span>
                            ))
                          ) : (
                            <span className="text-[12px] text-[#64748b] italic">Sin equipos vinculados</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#1e293b]">
                      <button
                        onClick={() => handleAbrirAutorizacionKit(kit)}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                          esIncompleto
                            ? 'bg-[#fbbf24]/20 text-[#fbbf24] border-[#fbbf24]/50 hover:bg-[#fbbf24]/30'
                            : 'bg-[#2563eb] text-[#f8fafc] border-[#2563eb] hover:bg-[#1d4ed8]'
                        }`}
                      >
                        <span className="inline-flex items-center justify-center gap-1.5">
                          {esIncompleto ? <><BoltIcon />Autorizar Salida Excepcional (RF7)</> : <><CheckIcon />Vincular Kit a Evento</>}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 3: MERMAS Y AUDITORÍA DE CIERRE MENSUAL (RF13) */}
      {!cargandoInventario && !errorInventario && tabActiva === 'bajas' && (
        <div className="space-y-6">
          <div className="bg-[#0f172a] border border-[#f87171]/40 rounded-xl p-6 flex justify-between items-center bg-gradient-to-r from-[#0f172a] to-[#1e1b4b]">
            <div>
              <span className="text-xs font-bold text-[#f87171] uppercase tracking-wider">Consolidado Mensual y Auditoría (RF13)</span>
              <h2 className="text-2xl font-bold text-[#f8fafc] mt-1 m-0">Impacto Financiero de Mermas</h2>
              <p className="text-xs text-[#94a3b8] mt-1.5 max-w-xl">
                Al emitir la auditoría de cierre, las mermas activas pasan a estado "Auditado", el contador de pérdida vuelve a $0 CLP y se guarda el histórico consolidado.
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-[#94a3b8] block mb-1">Pérdida Período Actual</span>
              <span className="text-3xl font-extrabold text-[#f87171] block">
                ${perdidaTotalCalculada.toLocaleString('es-CL')} CLP
              </span>
              <button
                onClick={handleGenerarInformeAuditoria}
                disabled={mermasPendientes.length === 0 || generandoAuditoria}
                className="mt-3 px-4 py-2 bg-[#f87171] hover:bg-[#ef4444] disabled:opacity-50 text-[#090d16] font-bold rounded-lg text-xs transition-colors cursor-pointer border-none shadow-lg"
              >
                {generandoAuditoria ? 'Generando Cierre...' : <span className="inline-flex items-center gap-1.5"><FileIcon />Emitir Informe de Auditoría de Mermas</span>}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* TABLA 1: Mermas Activas del Período Actual */}
            <div className="bg-[#0f172a] border border-[#fbbf24]/30 rounded-xl overflow-hidden shadow-xl">
              <div className="p-4 bg-[#0b1120] border-b border-[#1e293b] flex justify-between items-center">
                <h3 className="text-sm font-bold text-[#fbbf24] m-0 uppercase tracking-wider">Mermas Activas del Mes ({mermasPendientes.length})</h3>
                <span className="text-xs text-[#94a3b8]">Pendientes de Cierre Mensual</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="bg-[#0b1120] text-[#64748b] border-b border-[#1e293b]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Equipo</th>
                      <th className="py-3 px-4 font-semibold">Serie</th>
                      <th className="py-3 px-4 font-semibold">Estado</th>
                      <th className="py-3 px-4 font-semibold">Valor Reposición</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mermasPendientes.map((item) => (
                      <tr key={item.id} className="border-b border-[#1e293b] hover:bg-[#1e293b]/40">
                        <td className="py-3 px-4 font-medium text-[#f8fafc]">{item.nombre}</td>
                        <td className="py-3 px-4 font-mono text-[#fbbf24]">{item.serie || 'N/A'}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${obtenerClasesBadge(item.estado)}`}>
                            {item.estado}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-[#f87171]">
                          ${Number(item.valorReposicion || 0).toLocaleString('es-CL')}
                        </td>
                      </tr>
                    ))}
                    {mermasPendientes.length === 0 && (
                      <tr>
                        <td colSpan="4" className="py-8 text-center text-[#4ade80] font-semibold">
                          <span className="inline-flex items-center justify-center gap-1.5"><CheckIcon />$0 CLP en mermas activas. No hay pérdidas pendientes por auditar en el mes vigente.</span>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TABLA 2: Histórico de Consolidados Emitidos (Auditorías Anteriores) */}
            <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden shadow-xl">
              <div className="p-4 bg-[#0b1120] border-b border-[#1e293b] flex justify-between items-center">
                <h3 className="text-sm font-bold text-[#38bdf8] m-0 uppercase tracking-wider">Histórico de Consolidados Emitidos ({historialAuditorias.length})</h3>
                <span className="text-xs text-[#94a3b8]">Auditorías Cerradas Anteriormente</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="bg-[#0b1120] text-[#64748b] border-b border-[#1e293b]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Cierre #</th>
                      <th className="py-3 px-4 font-semibold">Período / Emisión</th>
                      <th className="py-3 px-4 font-semibold">Jefe Técnico</th>
                      <th className="py-3 px-4 font-semibold">Monto Consolidado</th>
                      <th className="py-3 px-4 font-semibold text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historialAuditorias.map((aud) => (
                      <tr key={aud.id} className="border-b border-[#1e293b] hover:bg-[#1e293b]/40 cursor-pointer" onClick={() => handleVerAuditoriaHistorica(aud)}>
                        <td className="py-3 px-4 font-mono text-[#38bdf8]">#AUD-{aud.id}</td>
                        <td className="py-3 px-4 text-[#f8fafc] font-medium">{aud.periodo}</td>
                        <td className="py-3 px-4 text-[#94a3b8]">{aud.auditadoPor}</td>
                        <td className="py-3 px-4 font-bold text-[#f87171]">
                          ${Number(aud.impactoFinancieroTotal || 0).toLocaleString('es-CL')}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleVerAuditoriaHistorica(aud); }}
                            className="text-[#38bdf8] hover:text-[#7dd3fc] bg-transparent border border-[#38bdf8]/30 hover:border-[#38bdf8] px-2.5 py-1 rounded text-xs transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5"><EyeIcon />Ver Consolidado</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                    {historialAuditorias.length === 0 && (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-[#64748b]">
                          No hay informes de auditoría cerrados guardados en el histórico.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REGISTRAR NUEVO EQUIPO (RF9) */}
      {mostrarModalEquipo && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#1e293b] pb-4 mb-4">
              <h3 className="text-lg font-bold text-[#f8fafc] m-0">Registrar Nuevo Equipo (RF9)</h3>
              <button onClick={() => setMostrarModalEquipo(false)} aria-label="Cerrar" className="text-[#64748b] hover:text-[#f8fafc] bg-transparent border-none cursor-pointer"><CloseIcon /></button>
            </div>
            <form onSubmit={handleGuardarEquipo} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#94a3b8] mb-1">Nombre del Equipo *</label>
                <input
                  type="text"
                  required
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  placeholder="Ej. Cámara Sony A7IV"
                  className="w-full bg-[#0b1120] border border-[#334155] rounded-lg px-3 py-2 text-xs text-[#f8fafc] focus:outline-none focus:border-[#2563eb]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#94a3b8] mb-1">Categoría / Tipo *</label>
                  <select
                    value={nuevoTipo}
                    onChange={(e) => setNuevoTipo(e.target.value)}
                    className="w-full bg-[#0b1120] border border-[#334155] rounded-lg px-3 py-2 text-xs text-[#f8fafc] focus:outline-none focus:border-[#2563eb]"
                  >
                    <option className="bg-[#0b1120] text-[#f8fafc]">Cámara</option>
                    <option className="bg-[#0b1120] text-[#f8fafc]">Trípode</option>
                    <option className="bg-[#0b1120] text-[#f8fafc]">Cable</option>
                    <option className="bg-[#0b1120] text-[#f8fafc]">Monitor</option>
                    <option className="bg-[#0b1120] text-[#f8fafc]">Audio</option>
                    <option className="bg-[#0b1120] text-[#f8fafc]">Switch</option>
                    <option className="bg-[#0b1120] text-[#f8fafc]">Iluminación</option>
                    <option className="bg-[#0b1120] text-[#f8fafc]">Accesorios</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#94a3b8] mb-1">Número de Serie *</label>
                  <input
                    type="text"
                    required
                    value={nuevaSerie}
                    onChange={(e) => setNuevaSerie(e.target.value)}
                    placeholder="SN-000-XXX"
                    className="w-full bg-[#0b1120] border border-[#334155] rounded-lg px-3 py-2 text-xs text-[#f8fafc] focus:outline-none focus:border-[#2563eb]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#94a3b8] mb-1">Valor de Reposición Monetario (CLP) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  value={nuevoValor}
                  onKeyDown={(e) => ['+', '-', 'e', 'E', ' '].includes(e.key) && e.preventDefault()}
                  onChange={(e) => setNuevoValor(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="1500000"
                  className="w-full bg-[#0b1120] border border-[#334155] rounded-lg px-3 py-2 text-xs text-[#f8fafc] focus:outline-none focus:border-[#2563eb]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-[#1e293b]">
                <button type="button" onClick={() => setMostrarModalEquipo(false)} className="px-4 py-2 bg-[#1e293b] text-[#94a3b8] rounded-lg text-xs font-semibold border border-transparent">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-[#2563eb] text-[#f8fafc] rounded-lg text-xs font-semibold border-none cursor-pointer hover:bg-[#1d4ed8]">Guardar Equipo</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREAR NUEVO KIT (RF7) */}
      {mostrarModalKit && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#1e293b] pb-4 mb-4">
              <h3 className="text-lg font-bold text-[#f8fafc] m-0">Crear Kit de Equipos (RF7)</h3>
              <button onClick={() => setMostrarModalKit(false)} aria-label="Cerrar" className="text-[#64748b] hover:text-[#f8fafc] bg-transparent border-none cursor-pointer"><CloseIcon /></button>
            </div>
            <form onSubmit={handleGuardarKit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#94a3b8] mb-1">Nombre del Kit *</label>
                <input
                  type="text"
                  required
                  value={nombreKit}
                  onChange={(e) => setNombreKit(e.target.value)}
                  placeholder="Ej. Kit Transmisión Fútbol Básica"
                  className="w-full bg-[#0b1120] border border-[#334155] rounded-lg px-3 py-2 text-xs text-[#f8fafc] focus:outline-none focus:border-[#2563eb]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#94a3b8] mb-1">Descripción del Kit</label>
                <textarea
                  rows="3"
                  value={descripcionKit}
                  onChange={(e) => setDescripcionKit(e.target.value)}
                  placeholder="Describe los componentes principales..."
                  className="w-full bg-[#0b1120] border border-[#334155] rounded-lg px-3 py-2 text-xs text-[#f8fafc] focus:outline-none focus:border-[#2563eb]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-[#1e293b]">
                <button type="button" onClick={() => setMostrarModalKit(false)} className="px-4 py-2 bg-[#1e293b] text-[#94a3b8] rounded-lg text-xs font-semibold border border-transparent">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-[#2563eb] text-[#f8fafc] rounded-lg text-xs font-semibold border-none cursor-pointer hover:bg-[#1d4ed8]">Guardar Kit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: AUTORIZACIÓN SALIDA DE KIT EXCEPCIONAL / ESTÁNDAR (RF7) */}
      {mostrarModalAutorizacion && kitSeleccionadoAutorizar && (() => {
        const equiposKit = kitSeleccionadoAutorizar.equipos || [];
        const tieneDanados = equiposKit.some((eq) => ['Dañado', 'Perdido'].includes(eq.estado));
        const esIncompleto = equiposKit.length < 2 || tieneDanados;

        return (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className={`bg-[#0f172a] border rounded-xl w-full max-w-lg p-6 shadow-2xl ${esIncompleto ? 'border-[#fbbf24]/50' : 'border-[#2563eb]/50'}`}>
              <div className="flex justify-between items-center border-b border-[#1e293b] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  {esIncompleto ? <BoltIcon className="h-5 w-5 text-[#fbbf24]" /> : <CheckIcon className="h-5 w-5 text-[#4ade80]" />}
                  <h3 className="text-base font-bold text-[#f8fafc] m-0">
                    {esIncompleto ? 'Autorización Excepcional de Salida (RF7)' : 'Vinculación Estándar de Kit a Evento'}
                  </h3>
                </div>
                <button onClick={() => setMostrarModalAutorizacion(false)} aria-label="Cerrar" className="text-[#64748b] hover:text-[#f8fafc] bg-transparent border-none cursor-pointer"><CloseIcon /></button>
              </div>

              {!resultadoAutorizacion ? (
                <form onSubmit={handleEjecutarAutorizacionSalida} className="space-y-4">
                  {esIncompleto ? (
                    <div className="bg-[#fbbf24]/10 border border-[#fbbf24]/30 rounded-lg p-3.5 text-xs text-[#fbbf24]">
                      <p className="font-bold m-0 mb-1">Advertencia de Excepción Operativa:</p>
                      <p className="m-0">
                        Este kit se encuentra <strong>Incompleto o con Equipos Dañados</strong>. Esta acción está restringida al <strong>Jefe Técnico</strong> para eventos en estado <strong>"Abierto"</strong> o <strong>"En planificación"</strong>.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-[#4ade80]/10 border border-[#4ade80]/30 rounded-lg p-3.5 text-xs text-[#4ade80]">
                      <p className="font-bold m-0 mb-1">Kit Completo y Verificado:</p>
                      <p className="m-0">Todos los equipos están disponibles y en estado óptimo para salir a terreno.</p>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#94a3b8] mb-1">Kit Seleccionado</label>
                    <input
                      type="text"
                      disabled
                      value={`${kitSeleccionadoAutorizar.nombre} (ID #${kitSeleccionadoAutorizar.id})`}
                      className="w-full bg-[#0b1120] border border-[#334155] rounded-lg px-3 py-2 text-xs text-[#38bdf8] font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#94a3b8] mb-1">ID del Evento Destino *</label>
                    <input
                      type="text"
                      required
                      value={eventoIdAutorizar}
                      onChange={(e) => setEventoIdAutorizar(e.target.value)}
                      placeholder="Ej. 101"
                      className="w-full bg-[#0b1120] border border-[#334155] rounded-lg px-3 py-2 text-xs text-[#f8fafc] focus:outline-none focus:border-[#2563eb]"
                    />
                  </div>

                  {esIncompleto && (
                    <div className="bg-[#0b1120] border border-[#334155] rounded-lg p-3.5 space-y-2">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          required
                          checked={confirmadoResponsabilidad}
                          onChange={(e) => setConfirmadoResponsabilidad(e.target.checked)}
                          className="mt-0.5 accent-[#2563eb]"
                        />
                        <span className="text-xs text-[#f8fafc]">
                          Autorizo la vinculación y salida operativa de este kit logístico incompleto / con equipos dañados <strong>bajo mi responsabilidad explícita</strong>.
                        </span>
                      </label>
                    </div>
                  )}

                  <div className="flex justify-end gap-3 pt-4 border-t border-[#1e293b]">
                    <button type="button" onClick={() => setMostrarModalAutorizacion(false)} className="px-4 py-2 bg-[#1e293b] text-[#94a3b8] rounded-lg text-xs font-semibold">Cancelar</button>
                    <button
                      type="submit"
                      disabled={(esIncompleto && !confirmadoResponsabilidad) || procesandoAutorizacion}
                      className={`px-4 py-2 rounded-lg text-xs font-bold border-none cursor-pointer transition-colors disabled:opacity-50 ${
                        esIncompleto
                          ? 'bg-[#fbbf24] text-[#090d16] hover:bg-[#f59e0b]'
                          : 'bg-[#2563eb] text-[#f8fafc] hover:bg-[#1d4ed8]'
                      }`}
                    >
                      {procesandoAutorizacion
                        ? 'Procesando...'
                        : esIncompleto
                        ? 'Confirmar salida bajo mi responsabilidad'
                        : 'Vincular Kit a Evento'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="bg-[#4ade80]/10 border border-[#4ade80]/30 rounded-lg p-4 text-xs text-[#4ade80]">
                    <p className="font-bold text-sm m-0 mb-1 flex items-center gap-1.5"><CheckIcon />Vinculación Registrada Exitosamente</p>
                    <p className="m-0">El estado de la vinculación ha cambiado a <strong>Exitosa</strong>.</p>
                  </div>

                  <div className="bg-[#0b1120] border border-[#1e293b] rounded-lg p-4 space-y-2 text-xs text-[#94a3b8]">
                    <p className="m-0"><strong className="text-[#f8fafc]">Log Inmutable ID:</strong> #{resultadoAutorizacion.log?.id || 'N/A'}</p>
                    <p className="m-0"><strong className="text-[#f8fafc]">Jefe Técnico Responsable:</strong> {resultadoAutorizacion.log?.jefeTecnico || 'Jefe Técnico'}</p>
                    <p className="m-0"><strong className="text-[#f8fafc]">Notificación a Gerencia:</strong> Correo automático enviado (gerencia@sixseven.cl)</p>
                  </div>

                  <div className="flex justify-end pt-3">
                    <button onClick={() => setMostrarModalAutorizacion(false)} className="px-4 py-2 bg-[#2563eb] text-[#f8fafc] rounded-lg text-xs font-semibold">Entendido / Cerrar</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* MODAL: INFORME DE AUDITORÍA DE MERMAS (IMPRESIÓN LIMPIA - RF13) */}
      {mostrarModalAuditoria && datosAuditoria && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0f172a] border border-[#334155] rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-8 shadow-2xl relative">
            
            <div id="area-impresion-auditoria">
              <div className="flex justify-between items-start border-b border-[#334155] pb-4 mb-6">
                <div>
                  <span className="text-xs font-bold text-[#38bdf8] uppercase tracking-wider block mb-1">Six Seven Transmisiones — Control Contable de Inventario</span>
                  <h2 className="text-xl font-bold text-[#f8fafc] m-0">{datosAuditoria.titulo || 'Informe Consolidado de Auditoría de Mermas'}</h2>
                  <p className="text-xs text-[#94a3b8] mt-1 m-0">Período: {datosAuditoria.periodo} · Emisión: {new Date(datosAuditoria.fechaEmision).toLocaleString('es-CL')}</p>
                </div>
                <button
                  onClick={() => setMostrarModalAuditoria(false)}
                  className="no-imprimir text-[#64748b] hover:text-[#f8fafc] bg-transparent border-none text-xl cursor-pointer"
                >
                  <CloseIcon />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-6 bg-[#0b1120] p-4 rounded-lg border border-[#1e293b]">
                <div>
                  <span className="text-[11px] text-[#64748b] uppercase font-bold block">Auditado Por</span>
                  <span className="text-sm font-semibold text-[#f8fafc]">{datosAuditoria.auditadoPor}</span>
                </div>
                <div>
                  <span className="text-[11px] text-[#64748b] uppercase font-bold block">Equipos Afectados</span>
                  <span className="text-sm font-semibold text-[#fbbf24]">{datosAuditoria.cantidadEquiposAfectados} unidades</span>
                </div>
                <div>
                  <span className="text-[11px] text-[#64748b] uppercase font-bold block">Impacto Financiero Total</span>
                  <span className="text-base font-bold text-[#f87171]">${(datosAuditoria.impactoFinancieroTotal || 0).toLocaleString('es-CL')} CLP</span>
                </div>
              </div>

              <h4 className="text-xs font-bold text-[#94a3b8] uppercase tracking-wider mb-3">Detalle de Equipos Consolidados en la Auditoría</h4>
              <table className="w-full border-collapse text-left text-xs mb-6 border border-[#1e293b]">
                <thead className="bg-[#0b1120] text-[#64748b]">
                  <tr>
                    <th className="py-2.5 px-3 border-b border-[#1e293b]">Equipo</th>
                    <th className="py-2.5 px-3 border-b border-[#1e293b]">Categoría</th>
                    <th className="py-2.5 px-3 border-b border-[#1e293b]">Serie</th>
                    <th className="py-2.5 px-3 border-b border-[#1e293b]">Estado Registrado</th>
                    <th className="py-2.5 px-3 border-b border-[#1e293b]">Valor Reposición</th>
                  </tr>
                </thead>
                <tbody>
                  {(datosAuditoria.detalleMermas || []).map((eq) => (
                    <tr key={eq.id} className="border-b border-[#1e293b]">
                      <td className="py-2 px-3 text-[#f8fafc]">{eq.nombre}</td>
                      <td className="py-2 px-3 text-[#94a3b8]">{eq.tipo}</td>
                      <td className="py-2 px-3 font-mono text-[#38bdf8]">{eq.serie || 'N/A'}</td>
                      <td className="py-2 px-3 text-[#f87171]">{eq.estado}</td>
                      <td className="py-2 px-3 font-bold text-[#f8fafc]">${Number(eq.valorReposicion || 0).toLocaleString('es-CL')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-[#334155] pt-6 flex justify-between items-end">
                <div className="text-center">
                  <div className="w-48 border-b border-[#64748b] mb-1"></div>
                  <span className="text-[11px] text-[#94a3b8]">Firma Jefe Técnico (Auditor de Bodega)</span>
                </div>
                <div className="no-imprimir flex gap-3">
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-[#2563eb] text-[#f8fafc] rounded-lg text-xs font-semibold hover:bg-[#1d4ed8]"
                  >
                    <span className="inline-flex items-center gap-1.5"><PrinterIcon />Imprimir / Guardar PDF</span>
                  </button>
                  <button
                    onClick={() => setMostrarModalAuditoria(false)}
                    className="px-4 py-2 bg-[#1e293b] text-[#94a3b8] rounded-lg text-xs font-semibold"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}