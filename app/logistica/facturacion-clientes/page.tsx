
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
  tipoServicio: string;
  contenedor: string;
  origen: string;
  destino: string;
  transportista: string;
};

const CLAVE_OPERACIONES = 'sistema-logistica-detalle-diario-v1';

export default function FacturacionClientesPage() {
  const router = useRouter();

  const [operaciones, setOperaciones] = useState<Operacion[]>([]);
  const [datosCargados, setDatosCargados] = useState(false);
  const [clienteSeleccionado, setClienteSeleccionado] = useState('TODOS');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [consultado, setConsultado] = useState(false);

  useEffect(() => {
    try {
      const guardadas = localStorage.getItem(CLAVE_OPERACIONES);

      if (guardadas) {
        setOperaciones(JSON.parse(guardadas) as Operacion[]);
      }
    } catch (error) {
      console.error('No se pudieron cargar las operaciones:', error);
    } finally {
      setDatosCargados(true);
    }
  }, []);

  const clientes = useMemo(() => {
    return Array.from(
      new Set(
        operaciones
          .map((operacion) => operacion.cliente.trim())
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b, 'es'));
  }, [operaciones]);

  const operacionesFiltradas = useMemo(() => {
    if (!consultado) return [];

    return operaciones.filter((operacion) => {
      const cumpleFecha =
        (!fechaDesde || operacion.fecha >= fechaDesde) &&
        (!fechaHasta || operacion.fecha <= fechaHasta);

      const cumpleCliente =
        clienteSeleccionado === 'TODOS' ||
        operacion.cliente.trim() === clienteSeleccionado;

      return cumpleFecha && cumpleCliente;
    });
  }, [
    operaciones,
    fechaDesde,
    fechaHasta,
    clienteSeleccionado,
    consultado,
  ]);

  const gruposPorCliente = useMemo(() => {
    const grupos = new Map<string, string[]>();

    operacionesFiltradas.forEach((operacion) => {
      const nombre = operacion.cliente.trim() || 'Sin cliente';
      const numeroContenedor = operacion.contenedor.trim();

      if (!grupos.has(nombre)) {
        grupos.set(nombre, []);
      }

      if (
        numeroContenedor &&
        !grupos.get(nombre)!.some(
          (numero) => numero.toLowerCase() === numeroContenedor.toLowerCase()
        )
      ) {
        grupos.get(nombre)!.push(numeroContenedor);
      }
    });

    return Array.from(grupos.entries())
      .map(([cliente, contenedores]) => ({
        cliente,
        contenedores: contenedores.sort((a, b) => a.localeCompare(b, 'es')),
      }))
      .sort((a, b) => a.cliente.localeCompare(b.cliente, 'es'));
  }, [operacionesFiltradas]);

  const totalContenedores = gruposPorCliente.reduce(
    (total, grupo) => total + grupo.contenedores.length,
    0
  );

  function consultar() {
    if (fechaDesde && fechaHasta && fechaDesde > fechaHasta) {
      alert('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }

    setConsultado(true);
  }

  function limpiarConsulta() {
    setClienteSeleccionado('TODOS');
    setFechaDesde('');
    setFechaHasta('');
    setConsultado(false);
  }

  function imprimirInforme() {
    if (totalContenedores === 0) {
      alert('No hay contenedores para generar el informe.');
      return;
    }

    window.print();
  }

  if (!datosCargados) {
    return (
      <main className="min-h-screen bg-slate-100 p-8">
        <p className="text-slate-600">Cargando información...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-5 md:p-8">
      <div className="mx-auto max-w-5xl">

        <div className="mb-6 print:hidden">
          <button
            onClick={() => router.push('/logistica')}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={18} />
            Volver a Logística
          </button>
        </div>

        <div className="mb-7 print:hidden">
          <div className="mb-2 flex items-center gap-2 text-blue-700">
            <FileText size={20} />
            <span className="text-sm font-semibold uppercase tracking-wider">
              Módulo de Logística
            </span>
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            Facturación por cliente
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Consulta los contenedores registrados por cliente y fecha.
          </p>
        </div>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7 print:hidden">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Search size={21} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Filtrar contenedores
              </h2>
              <p className="text-sm text-slate-500">
                Selecciona un cliente o consulta todos los clientes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Cliente
              </label>

              <select
                value={clienteSeleccionado}
                onChange={(e) => {
                  setClienteSeleccionado(e.target.value);
                  setConsultado(false);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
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
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Desde la fecha
              </label>

              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => {
                  setFechaDesde(e.target.value);
                  setConsultado(false);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Hasta la fecha
              </label>

              <input
                type="date"
                value={fechaHasta}
                onChange={(e) => {
                  setFechaHasta(e.target.value);
                  setConsultado(false);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={limpiarConsulta}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Limpiar
            </button>

            <button
              type="button"
              onClick={consultar}
              className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              <Search size={18} />
              Consultar
            </button>
          </div>
        </section>

        {!consultado ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm print:hidden">
            <CalendarDays
              size={38}
              className="mx-auto mb-3 text-slate-300"
            />

            <h2 className="text-lg font-semibold text-slate-700">
              Selecciona los filtros para consultar
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              El informe mostrará únicamente los clientes y sus contenedores.
            </p>
          </section>
        ) : (
          <>
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center print:hidden">
              <p className="text-sm font-medium text-slate-600">
                {totalContenedores} contenedores encontrados
              </p>

              <button
                type="button"
                onClick={imprimirInforme}
                disabled={totalContenedores === 0}
                className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Printer size={18} />
                Imprimir / Guardar PDF
              </button>
            </div>

            <section
              id="informe-contenedores"
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8 print:border-0 print:p-0 print:shadow-none"
            >
              {gruposPorCliente.length === 0 ? (
                <p className="py-12 text-center text-slate-500">
                  No se encontraron contenedores para los filtros seleccionados.
                </p>
              ) : (
                <div className="space-y-8">
                  {gruposPorCliente.map((grupo) => (
                    <div
                      key={grupo.cliente}
                      className="break-inside-avoid border-b border-slate-200 pb-6 last:border-b-0"
                    >
                      <h2 className="text-xl font-bold text-slate-900">
                        CLIENTE: {grupo.cliente}
                      </h2>

                      <p className="mt-2 text-base font-semibold text-blue-700 print:text-black">
                        {grupo.contenedores.length}{' '}
                        {grupo.contenedores.length === 1
                          ? 'contenedor'
                          : 'contenedores'}
                      </p>

                      <div className="mt-4">
                        <h3 className="mb-2 text-sm font-semibold text-slate-600">
                          Números de contenedores
                        </h3>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {grupo.contenedores.map((numero, index) => (
                            <p
                              key={`${grupo.cliente}-${numero}`}
                              className="rounded-lg bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 print:rounded-none print:bg-white print:px-0"
                            >
                              {index + 1}. {numero}
                            </p>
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

          body * {
            visibility: hidden !important;
          }

          #informe-contenedores,
          #informe-contenedores * {
            visibility: visible !important;
          }

          #informe-contenedores {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            box-shadow: none !important;
          }

          .break-inside-avoid {
            break-inside: avoid;
          }
        }
      `}</style>
    </main>
  );
}
