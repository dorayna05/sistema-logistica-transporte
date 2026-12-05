
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  FileText,
  Search,
  Printer,
  CalendarDays,
} from 'lucide-react';

type Operacion = {
  id: number;
  fecha: string;
  cliente: string;
  tipoServicio?: string;
  contenedor: string;
  origen?: string;
  destino?: string;
  transportista?: string;
};

const CLAVE_OPERACIONES = 'sistema-logistica-detalle-diario-v1';

type GrupoCliente = {
  cliente: string;
  viajes: Operacion[];
  contenedores: string[];
};

export default function FacturacionClientesPage() {
  const router = useRouter();

  const [operaciones, setOperaciones] = useState<Operacion[]>([]);
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [clienteSeleccionado, setClienteSeleccionado] = useState('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [consultado, setConsultado] = useState(false);

  function cargarOperaciones(): Operacion[] {
    try {
      const guardado = localStorage.getItem(CLAVE_OPERACIONES);

      if (!guardado) {
        console.warn('No se encontraron registros de Detalle Diario.');
        return [];
      }

      const datos = JSON.parse(guardado);

      if (!Array.isArray(datos)) {
        console.error('El historial de Detalle Diario no tiene formato de lista.');
        return [];
      }

      return datos.filter(
        (operacion): operacion is Operacion =>
          operacion !== null &&
          typeof operacion === 'object' &&
          typeof operacion.cliente === 'string'
      );
    } catch (error) {
      console.error('Error leyendo los registros de Detalle Diario:', error);
      return [];
    }
  }

  useEffect(() => {
    setOperaciones(cargarOperaciones());
  }, []);

  const clientes = useMemo(() => {
    return Array.from(
      new Set(
        operaciones
          .map((operacion) => operacion.cliente.trim())
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [operaciones]);

  const operacionesFiltradas = useMemo(() => {
    if (!consultado) return [];

    return operaciones.filter((operacion) => {
      const fecha = String(operacion.fecha || '').slice(0, 10);
      const cliente = operacion.cliente.trim();

      const cumpleDesde = !fechaDesde || fecha >= fechaDesde;
      const cumpleHasta = !fechaHasta || fecha <= fechaHasta;

      const cumpleCliente =
        clienteSeleccionado === 'TODOS' ||
        cliente.toLowerCase() === clienteSeleccionado.toLowerCase();

      const termino = busqueda.trim().toLowerCase();

      const cumpleBusqueda =
        !termino ||
        cliente.toLowerCase().includes(termino) ||
        String(operacion.contenedor || '').toLowerCase().includes(termino);

      return (
        cumpleDesde &&
        cumpleHasta &&
        cumpleCliente &&
        cumpleBusqueda
      );
    });
  }, [
    operaciones,
    fechaDesde,
    fechaHasta,
    clienteSeleccionado,
    busqueda,
    consultado,
  ]);

  const gruposPorCliente = useMemo<GrupoCliente[]>(() => {
    const grupos = new Map<string, Operacion[]>();

    operacionesFiltradas.forEach((operacion) => {
      const nombre = operacion.cliente.trim();

      if (!nombre) return;

      const clave = nombre.toLocaleLowerCase('es');
      const nombreExistente = Array.from(grupos.keys()).find(
        (cliente) => cliente.toLocaleLowerCase('es') === clave
      );

      const claveGrupo = nombreExistente || nombre;

      if (!grupos.has(claveGrupo)) {
        grupos.set(claveGrupo, []);
      }

      grupos.get(claveGrupo)!.push(operacion);
    });

    return Array.from(grupos.entries())
      .map(([cliente, viajes]) => ({
        cliente,
        viajes: [...viajes].sort((a, b) =>
          String(a.fecha || '').localeCompare(String(b.fecha || ''))
        ),
        // Cada registro cuenta. No se eliminan contenedores repetidos.
        contenedores: viajes.map(
          (viaje) => String(viaje.contenedor || '').trim() || 'Sin contenedor'
        ),
      }))
      .sort((a, b) => a.cliente.localeCompare(b.cliente));
  }, [operacionesFiltradas]);

  const totalViajes = operacionesFiltradas.length;

  const totalContenedores = operacionesFiltradas.filter(
    (operacion) => String(operacion.contenedor || '').trim() !== ''
  ).length;

  const consultar = () => {
    // Leer nuevamente el almacenamiento original de Detalle Diario.
    const registrosActualizados = cargarOperaciones();

    setOperaciones(registrosActualizados);
    setConsultado(true);
  };

  const limpiar = () => {
    setFechaDesde('');
    setFechaHasta('');
    setClienteSeleccionado('TODOS');
    setBusqueda('');
    setConsultado(false);
  };

  const imprimir = () => {
    if (gruposPorCliente.length === 0) return;
    window.print();
  };

  const formatearFecha = (fecha: string) => {
    if (!fecha) return '';

    const partes = fecha.slice(0, 10).split('-');

    if (partes.length !== 3) return fecha;

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  };

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50"
              title="Volver"
            >
              <ArrowLeft size={20} />
            </button>

            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                Facturación por cliente
              </h1>
              <p className="text-sm text-slate-500">
                Historial de viajes registrado en Detalle Diario
              </p>
            </div>
          </div>

          <button
            onClick={imprimir}
            disabled={!consultado || gruposPorCliente.length === 0}
            className="flex items-center gap-2 rounded-xl bg-[#183451] px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-[#244969] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Printer size={18} />
            Imprimir / PDF
          </button>
        </div>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm no-print">
          <div className="mb-5 flex items-center gap-2">
            <CalendarDays className="text-[#183451]" size={21} />
            <h2 className="font-bold text-slate-800">
              Filtros de consulta
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-600">
                Fecha desde
              </label>
              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-3 text-slate-700 outline-none focus:border-[#183451] focus:ring-2 focus:ring-[#183451]/10"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-600">
                Fecha hasta
              </label>
              <input
                type="date"
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-3 text-slate-700 outline-none focus:border-[#183451] focus:ring-2 focus:ring-[#183451]/10"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-600">
                Cliente
              </label>
              <select
                value={clienteSeleccionado}
                onChange={(e) => setClienteSeleccionado(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-700 outline-none focus:border-[#183451] focus:ring-2 focus:ring-[#183451]/10"
              >
                <option value="TODOS">Todos los clientes</option>
                {clientes.map((cliente) => (
                  <option key={cliente} value={cliente}>
                    {cliente}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-600">
                Buscar cliente o contenedor
              </label>
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar..."
                  className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-3 text-slate-700 outline-none focus:border-[#183451] focus:ring-2 focus:ring-[#183451]/10"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <button
              onClick={limpiar}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Limpiar
            </button>

            <button
              onClick={consultar}
              className="flex items-center gap-2 rounded-xl bg-[#183451] px-6 py-3 font-semibold text-white transition hover:bg-[#244969]"
            >
              <Search size={18} />
              Consultar historial
            </button>
          </div>
        </section>

        {consultado && (
          <>
            <section className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3 no-print">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <FileText size={22} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Total de viajes</p>
                    <p className="text-2xl font-bold text-slate-800">
                      {totalViajes}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <FileText size={22} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">
                      Total de contenedores registrados
                    </p>
                    <p className="text-2xl font-bold text-slate-800">
                      {totalContenedores}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                    <FileText size={22} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">
                      Clientes encontrados
                    </p>
                    <p className="text-2xl font-bold text-slate-800">
                      {gruposPorCliente.length}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm print-container">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 no-print">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Historial de viajes por cliente
                  </h2>
                  <p className="text-sm text-slate-500">
                    Información extraída directamente de Detalle Diario
                  </p>
                </div>

                <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-600">
                  {totalViajes} viajes
                </span>
              </div>

              {gruposPorCliente.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center no-print">
                  <FileText
                    size={36}
                    className="mx-auto mb-3 text-slate-300"
                  />
                  <p className="font-semibold text-slate-600">
                    No hay viajes para los filtros seleccionados
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Comprueba las fechas o selecciona otro cliente.
                  </p>
                </div>
              ) : (
                <div className="space-y-5 print-groups">
                  {gruposPorCliente.map((grupo) => (
                    <div
                      key={grupo.cliente}
                      className="overflow-hidden rounded-xl border border-slate-200 print-client"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-5 py-4 print-heading">
                        <h3 className="font-bold text-[#183451]">
                          {grupo.cliente}
                        </h3>

                        <div className="flex flex-wrap gap-2 text-sm">
                          <span className="rounded-lg bg-blue-100 px-3 py-1.5 font-semibold text-blue-800">
                            {grupo.viajes.length} viajes registrados
                          </span>
                          <span className="rounded-lg bg-emerald-100 px-3 py-1.5 font-semibold text-emerald-800">
                            {grupo.contenedores.length} contenedores
                          </span>
                        </div>
                      </div>

                      <div className="p-5">
                        <h4 className="mb-3 text-sm font-bold text-slate-600">
                          Números de contenedores
                        </h4>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                          {grupo.contenedores.map((contenedor, index) => (
                            <div
                              key={`${grupo.cliente}-${index}`}
                              className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-3"
                            >
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                                {index + 1}
                              </span>
                              <span className="font-semibold text-slate-800">
                                {contenedor}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {!consultado && (
          <section className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center shadow-sm no-print">
            <FileText
              size={42}
              className="mx-auto mb-4 text-slate-300"
            />
            <h2 className="font-bold text-slate-700">
              Consulta el historial de viajes
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Selecciona el período y el cliente para extraer los viajes
              registrados en Detalle Diario.
            </p>
          </section>
        )}
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: portrait;
            margin: 15mm;
          }

          body {
            background: white !important;
          }

          .no-print {
            display: none !important;
          }

          main {
            min-height: auto !important;
            padding: 0 !important;
            background: white !important;
          }

          main > div {
            max-width: none !important;
          }

          .print-container {
            border: none !important;
            padding: 0 !important;
          }

          .print-groups {
            display: block !important;
          }

          .print-client {
            break-after: page;
            page-break-after: always;
            border: 1px solid #cbd5e1 !important;
            overflow: visible !important;
          }

          .print-client:last-child {
            break-after: auto;
            page-break-after: auto;
          }

          .print-heading {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>
    </main>
  );
}
