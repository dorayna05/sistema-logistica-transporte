
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Printer,
  Search,
  FileText,
} from 'lucide-react';

type Operacion = {
  id: number;
  fecha: string;
  cliente: string;
  contenedor: string;
  transportista: string;
};

const CLAVE_OPERACIONES = 'sistema-logistica-detalle-diario-v1';

export default function ReporteLogisticaPage() {
  const router = useRouter();

  const [operaciones, setOperaciones] = useState<Operacion[]>([]);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [transportista, setTransportista] = useState('Todos');
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    try {
      const guardado = localStorage.getItem(CLAVE_OPERACIONES);

      if (guardado) {
        setOperaciones(JSON.parse(guardado));
      }
    } catch (error) {
      console.error('Error al cargar las operaciones:', error);
    }

    setCargado(true);
  }, []);

  const transportistas = useMemo(() => {
    return Array.from(
      new Set(
        operaciones
          .map((op) => op.transportista?.trim())
          .filter((nombre): nombre is string => Boolean(nombre))
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [operaciones]);

  const operacionesFiltradas = useMemo(() => {
    return operaciones
      .filter((op) => {
        const dentroFechaInicio =
          !fechaInicio || op.fecha >= fechaInicio;

        const dentroFechaFin =
          !fechaFin || op.fecha <= fechaFin;

        const coincideTransportista =
          transportista === 'Todos' ||
          op.transportista === transportista;

        return (
          dentroFechaInicio &&
          dentroFechaFin &&
          coincideTransportista
        );
      })
      .sort((a, b) => {
        const comparacion =
          (a.transportista || '').localeCompare(
            b.transportista || ''
          );

        if (comparacion !== 0) return comparacion;

        return a.fecha.localeCompare(b.fecha);
      });
  }, [operaciones, fechaInicio, fechaFin, transportista]);

  const grupos = useMemo(() => {
    const agrupados: Record<string, Operacion[]> = {};

    operacionesFiltradas.forEach((op) => {
      const nombre = op.transportista?.trim() || 'Sin transportista';

      if (!agrupados[nombre]) {
        agrupados[nombre] = [];
      }

      agrupados[nombre].push(op);
    });

    return Object.entries(agrupados);
  }, [operacionesFiltradas]);

  function limpiarFiltros() {
    setFechaInicio('');
    setFechaFin('');
    setTransportista('Todos');
  }

  function imprimirReporte() {
    if (operacionesFiltradas.length === 0) {
      alert('No hay registros para imprimir.');
      return;
    }

    window.print();
  }

  if (!cargado) {
    return (
      <div className="p-8 text-center text-gray-500">
        Cargando reporte...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-6 flex items-center gap-3 print:hidden">
          <button
            onClick={() => router.back()}
            className="rounded-lg border border-gray-300 bg-white p-2 text-gray-700 hover:bg-gray-50"
          >
            <ArrowLeft size={20} />
          </button>

          <div>
            <h1 className="text-2xl font-bold text-[#183451]">
              Reporte de Logística
            </h1>
            <p className="text-sm text-gray-500">
              Listado conjunto por transportistas
            </p>
          </div>
        </div>

        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm print:hidden">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays className="text-[#183451]" size={20} />
            <h2 className="font-semibold text-[#183451]">
              Filtrar por fechas
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Fecha inicial
              </label>
              <input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-2.5 outline-none focus:border-[#183451]"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Fecha final
              </label>
              <input
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-2.5 outline-none focus:border-[#183451]"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Transportista
              </label>
              <select
                value={transportista}
                onChange={(e) => setTransportista(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white p-2.5 outline-none focus:border-[#183451]"
              >
                <option value="Todos">Todos los transportistas</option>
                {transportistas.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={() => {}}
              className="flex items-center gap-2 rounded-lg bg-[#183451] px-5 py-2.5 font-medium text-white"
            >
              <Search size={18} />
              Filtrar
            </button>

            <button
              onClick={limpiarFiltros}
              className="rounded-lg border border-gray-300 px-5 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
            >
              Limpiar filtros
            </button>

            <button
              onClick={imprimirReporte}
              disabled={operacionesFiltradas.length === 0}
              className="ml-auto flex items-center gap-2 rounded-lg bg-green-700 px-5 py-2.5 font-medium text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Printer size={18} />
              Imprimir todo
            </button>
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <FileText size={18} />
            <span>
              {operacionesFiltradas.length} viajes encontrados
            </span>
          </div>
          <span className="text-sm font-medium text-[#183451]">
            {grupos.length} transportistas
          </span>
        </div>

        <div id="reporte-impresion" className="rounded-xl bg-white p-5 shadow-sm md:p-8 print:rounded-none print:p-0 print:shadow-none">
          <div className="mb-6 text-center">
            <h2 className="text-xl font-bold text-[#183451]">
              REPORTE GENERAL DE LOGÍSTICA
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Listado conjunto de viajes por transportista
            </p>

            {(fechaInicio || fechaFin) && (
              <p className="mt-2 text-sm text-gray-600">
                Período: {fechaInicio || 'Inicio'} al {fechaFin || 'Actualidad'}
              </p>
            )}
          </div>

          {grupos.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 p-10 text-center text-gray-500 print:hidden">
              No hay registros para los filtros seleccionados.
            </div>
          ) : (
            <div>
              {grupos.map(([nombre, registros]) => (
                <section
                  key={nombre}
                  className="mb-5 break-inside-avoid"
                >
                  <h3 className="mb-2 border-b-2 border-[#183451] bg-gray-100 px-3 py-2 font-bold text-[#183451] print:bg-gray-100">
                    {nombre}
                  </h3>

                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="w-1/2 border border-gray-300 px-3 py-2 text-left">
                          CLIENTE
                        </th>
                        <th className="w-1/2 border border-gray-300 px-3 py-2 text-left">
                          CONTENEDOR
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {registros.map((op) => (
                        <tr key={op.id}>
                          <td className="border border-gray-300 px-3 py-2">
                            {op.cliente}
                          </td>
                          <td className="border border-gray-300 px-3 py-2">
                            {op.contenedor}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ))}
            </div>
          )}

          <div className="mt-6 text-right text-xs text-gray-500">
            Total de viajes: {operacionesFiltradas.length}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: auto;
            margin: 12mm;
          }

          body {
            background: white !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          body * {
            visibility: hidden;
          }

          #reporte-impresion,
          #reporte-impresion * {
            visibility: visible;
          }

          #reporte-impresion {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0 !important;
            margin: 0 !important;
          }

          .break-inside-avoid {
            break-inside: avoid;
            page-break-inside: avoid;
          }

          table {
            width: 100%;
          }

          thead {
            display: table-header-group;
          }

          tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
}
