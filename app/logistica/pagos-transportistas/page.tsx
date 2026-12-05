
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Search,
  Printer,
  Fuel,
  Wallet,
  TrendingUp,
} from 'lucide-react';

type Operacion = {
  id: number | string;
  fecha: string;
  cliente: string;
  tipoServicio?: string;
  contenedor: string;
  origen?: string;
  destino?: string;
  transportista: string;
  pagoTransportista?: number;
};

type Tarifa = {
  id: number | string;
  cliente: string;
  tipoServicio: string;
  destino: string;
  precioBruto?: number;
  descuento?: number;
  montoNeto?: number;
  pagoTransportista: number;
};

type CombustibleViaje = {
  galones: number;
  precioGalon: number;
};

type CombustibleGuardado = Record<
  string,
  CombustibleViaje | undefined
>;

const KEY_OPERACIONES = 'sistema-logistica-detalle-diario-v1';
const KEY_TARIFAS = 'sistema-logistica-clientes-tarifas-v1';
const KEY_COMBUSTIBLE =
  'sistema-logistica-combustible-transportistas-v1';

const normalizar = (valor: string | undefined) =>
  (valor || '').trim().toLowerCase();

const esPropio = (nombre: string) =>
  normalizar(nombre) === 'propio';

function numero(valor: unknown): number {
  const resultado = Number(valor);
  return Number.isFinite(resultado) ? resultado : 0;
}

function moneda(valor: number) {
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP',
    minimumFractionDigits: 2,
  }).format(valor || 0);
}

export default function ReporteLogisticaPage() {
  const router = useRouter();

  const [operaciones, setOperaciones] = useState<Operacion[]>([]);
  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [combustible, setCombustible] =
    useState<CombustibleGuardado>({});

  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [filtroInicio, setFiltroInicio] = useState('');
  const [filtroFin, setFiltroFin] = useState('');
  const [filtroAplicado, setFiltroAplicado] = useState(false);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    try {
      const operacionesGuardadas =
        localStorage.getItem(KEY_OPERACIONES);
      const tarifasGuardadas =
        localStorage.getItem(KEY_TARIFAS);
      const combustibleGuardado =
        localStorage.getItem(KEY_COMBUSTIBLE);

      if (operacionesGuardadas) {
        const datos = JSON.parse(operacionesGuardadas);
        setOperaciones(Array.isArray(datos) ? datos : []);
      }

      if (tarifasGuardadas) {
        const datos = JSON.parse(tarifasGuardadas);
        setTarifas(Array.isArray(datos) ? datos : []);
      }

      if (combustibleGuardado) {
        const datos = JSON.parse(combustibleGuardado);
        setCombustible(
          datos && typeof datos === 'object' ? datos : {}
        );
      }
    } catch (error) {
      console.error('Error al cargar los datos:', error);
    }

    setCargado(true);
  }, []);

  useEffect(() => {
    if (cargado) {
      localStorage.setItem(
        KEY_COMBUSTIBLE,
        JSON.stringify(combustible)
      );
    }
  }, [combustible, cargado]);

  function obtenerTarifa(operacion: Operacion) {
    return tarifas.find(
      (item) =>
        normalizar(item.cliente) ===
          normalizar(operacion.cliente) &&
        normalizar(item.tipoServicio) ===
          normalizar(operacion.tipoServicio) &&
        normalizar(item.destino) ===
          normalizar(operacion.destino)
    );
  }

  function obtenerImportes(operacion: Operacion) {
    const tarifa = obtenerTarifa(operacion);

    const pagoBruto = numero(operacion.pagoTransportista);

    if (!tarifa) {
      return {
        tieneTarifa: false,
        bruto: 0,
        descuento: 0,
        neto: 0,
        pagoBruto,
      };
    }

    const bruto = numero(tarifa.precioBruto);

    const descuento =
      tarifa.descuento === undefined
        ? bruto * 0.10
        : numero(tarifa.descuento);

    const neto =
      tarifa.montoNeto === undefined
        ? bruto - descuento
        : numero(tarifa.montoNeto);

    return {
      tieneTarifa: true,
      bruto,
      descuento,
      neto,
      pagoBruto,
    };
  }

  function obtenerCombustible(operacionId: string | number) {
    return combustible[String(operacionId)] || {
      galones: 0,
      precioGalon: 0,
    };
  }

  function actualizarCombustible(
    operacionId: string | number,
    campo: keyof CombustibleViaje,
    valor: number
  ) {
    const id = String(operacionId);

    setCombustible((actual) => ({
      ...actual,
      [id]: {
        galones: actual[id]?.galones || 0,
        precioGalon: actual[id]?.precioGalon || 0,
        [campo]: valor,
      },
    }));
  }

  const operacionesFiltradas = useMemo(() => {
    if (!filtroAplicado) return [];

    return operaciones
      .filter((op) => {
        if (!op.transportista || esPropio(op.transportista)) {
          return false;
        }

        const dentroInicio =
          !filtroInicio || op.fecha >= filtroInicio;

        const dentroFin =
          !filtroFin || op.fecha <= filtroFin;

        return dentroInicio && dentroFin;
      })
      .sort((a, b) => {
        const comparacion = normalizar(a.transportista).localeCompare(
          normalizar(b.transportista)
        );

        if (comparacion !== 0) return comparacion;

        return a.fecha.localeCompare(b.fecha);
      });
  }, [
    operaciones,
    filtroInicio,
    filtroFin,
    filtroAplicado,
  ]);

  const grupos = useMemo(() => {
    const agrupados: Record<
      string,
      { nombre: string; registros: Operacion[] }
    > = {};

    operacionesFiltradas.forEach((op) => {
      const nombre = op.transportista.trim();
      const clave = normalizar(nombre);

      if (!agrupados[clave]) {
        agrupados[clave] = {
          nombre,
          registros: [],
        };
      }

      agrupados[clave].registros.push(op);
    });

    return Object.values(agrupados);
  }, [operacionesFiltradas]);

  const resumenGeneral = useMemo(() => {
    return operacionesFiltradas.reduce(
      (total, op) => {
        const importes = obtenerImportes(op);
        const datos = obtenerCombustible(op.id);
        const descuentoCombustible =
          numero(datos.galones) * numero(datos.precioGalon);

        total.bruto += importes.bruto;
        total.descuentos += importes.descuento;
        total.neto += importes.neto;
        total.pagoBruto += importes.pagoBruto;
        total.combustible += descuentoCombustible;
        total.pagoNeto +=
          importes.pagoBruto - descuentoCombustible;
        total.sinTarifa += importes.tieneTarifa ? 0 : 1;

        return total;
      },
      {
        bruto: 0,
        descuentos: 0,
        neto: 0,
        pagoBruto: 0,
        combustible: 0,
        pagoNeto: 0,
        sinTarifa: 0,
      }
    );
  }, [operacionesFiltradas, tarifas, combustible]);

  function obtenerResumenGrupo(registros: Operacion[]) {
    return registros.reduce(
      (total, op) => {
        const importes = obtenerImportes(op);
        const datos = obtenerCombustible(op.id);
        const descuentoCombustible =
          numero(datos.galones) * numero(datos.precioGalon);

        total.bruto += importes.bruto;
        total.descuentos += importes.descuento;
        total.neto += importes.neto;
        total.pagoBruto += importes.pagoBruto;
        total.combustible += descuentoCombustible;
        total.pagoNeto +=
          importes.pagoBruto - descuentoCombustible;

        return total;
      },
      {
        bruto: 0,
        descuentos: 0,
        neto: 0,
        pagoBruto: 0,
        combustible: 0,
        pagoNeto: 0,
      }
    );
  }

  function filtrarReporte() {
    if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
      alert(
        'La fecha inicial no puede ser posterior a la fecha final.'
      );
      return;
    }

    setFiltroInicio(fechaInicio);
    setFiltroFin(fechaFin);
    setFiltroAplicado(true);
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
      <div className="mx-auto max-w-7xl">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="rounded-lg border border-gray-300 bg-white p-2 text-gray-700 hover:bg-gray-50"
            >
              <ArrowLeft size={20} />
            </button>

            <div>
              <h1 className="text-2xl font-bold text-[#183451]">
                Pagos a Transportistas
              </h1>
              <p className="text-sm text-gray-500">
                Reporte de viajes, pagos y combustible
              </p>
            </div>
          </div>

          {filtroAplicado && (
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded-lg bg-[#183451] px-5 py-2.5 font-medium text-white hover:bg-[#244766]"
            >
              <Printer size={18} />
              Imprimir reporte
            </button>
          )}
        </div>

        <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm print:hidden">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays className="text-[#183451]" size={20} />
            <h2 className="font-semibold text-[#183451]">
              Filtrar por fechas
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
          </div>

          <div className="mt-5">
            <button
              onClick={filtrarReporte}
              className="flex items-center gap-2 rounded-lg bg-[#183451] px-5 py-2.5 font-medium text-white hover:bg-[#244766]"
            >
              <Search size={18} />
              Filtrar
            </button>
          </div>
        </section>

        {filtroAplicado && (
          <>
            <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 print:grid-cols-4">
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <p className="text-sm text-gray-500">Total de viajes</p>
                <p className="mt-2 text-2xl font-bold text-[#183451]">
                  {operacionesFiltradas.length}
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <p className="flex items-center gap-2 text-sm text-gray-500">
                  <Wallet size={17} />
                  Pago bruto
                </p>
                <p className="mt-2 text-xl font-bold text-[#183451]">
                  {moneda(resumenGeneral.pagoBruto)}
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <p className="flex items-center gap-2 text-sm text-gray-500">
                  <Fuel size={17} />
                  Descuento combustible
                </p>
                <p className="mt-2 text-xl font-bold text-red-600">
                  {moneda(resumenGeneral.combustible)}
                </p>
              </div>

              <div className="rounded-xl border border-green-200 bg-green-50 p-4 shadow-sm">
                <p className="flex items-center gap-2 text-sm text-green-700">
                  <TrendingUp size={17} />
                  Pago neto
                </p>
                <p className="mt-2 text-xl font-bold text-green-800">
                  {moneda(resumenGeneral.pagoNeto)}
                </p>
              </div>
            </section>

            <div
              id="reporte-impresion"
              className="rounded-xl bg-white p-5 shadow-sm md:p-8 print:rounded-none print:p-0 print:shadow-none"
            >
              <div className="mb-6 text-center">
                <h2 className="text-xl font-bold text-[#183451]">
                  REPORTE DE PAGOS A TRANSPORTISTAS
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                  Detalle conjunto de operaciones y pagos
                </p>

                {(filtroInicio || filtroFin) && (
                  <p className="mt-2 text-sm text-gray-600">
                    Período: {filtroInicio || 'Inicio'} al{' '}
                    {filtroFin || 'Actualidad'}
                  </p>
                )}
              </div>

              {grupos.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 p-10 text-center text-gray-500">
                  No hay registros para las fechas seleccionadas.
                </div>
              ) : (
                grupos.map(({ nombre, registros }) => {
                  const resumen = obtenerResumenGrupo(registros);

                  return (
                    <section
                      key={normalizar(nombre)}
                      className="mb-8 break-inside-avoid"
                    >
                      <h3 className="mb-3 border-b-2 border-[#183451] bg-gray-100 px-3 py-2 font-bold text-[#183451]">
                        {nombre}
                      </h3>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[1000px] border-collapse text-xs">
                          <thead>
                            <tr className="bg-gray-50">
                              <th className="border border-gray-300 px-2 py-2 text-left">FECHA</th>
                              <th className="border border-gray-300 px-2 py-2 text-left">CLIENTE</th>
                              <th className="border border-gray-300 px-2 py-2 text-left">CONTENEDOR</th>
                              <th className="border border-gray-300 px-2 py-2 text-right">BRUTO SERVICIO</th>
                              <th className="border border-gray-300 px-2 py-2 text-right">DESCUENTO</th>
                              <th className="border border-gray-300 px-2 py-2 text-right">NETO SERVICIO</th>
                              <th className="border border-gray-300 px-2 py-2 text-right">PAGO TRANSPORTISTA</th>
                              <th className="border border-gray-300 px-2 py-2 text-right">GALONES</th>
                              <th className="border border-gray-300 px-2 py-2 text-right">PRECIO GALÓN</th>
                              <th className="border border-gray-300 px-2 py-2 text-right">COMBUSTIBLE</th>
                              <th className="border border-gray-300 px-2 py-2 text-right">PAGO NETO</th>
                            </tr>
                          </thead>

                          <tbody>
                            {registros.map((op) => {
                              const importes = obtenerImportes(op);
                              const datos = obtenerCombustible(op.id);
                              const descuentoCombustible =
                                numero(datos.galones) * numero(datos.precioGalon);
                              const pagoNeto =
                                importes.pagoBruto - descuentoCombustible;

                              return (
                                <tr key={op.id}>
                                  <td className="whitespace-nowrap border border-gray-300 px-2 py-2">
                                    {op.fecha}
                                  </td>
                                  <td className="border border-gray-300 px-2 py-2">
                                    {op.cliente}
                                  </td>
                                  <td className="border border-gray-300 px-2 py-2">
                                    {op.contenedor}
                                  </td>
                                  <td className="whitespace-nowrap border border-gray-300 px-2 py-2 text-right">
                                    {importes.tieneTarifa ? moneda(importes.bruto) : 'Sin tarifa'}
                                  </td>
                                  <td className="whitespace-nowrap border border-gray-300 px-2 py-2 text-right">
                                    {moneda(importes.descuento)}
                                  </td>
                                  <td className="whitespace-nowrap border border-gray-300 px-2 py-2 text-right">
                                    {moneda(importes.neto)}
                                  </td>
                                  <td className="whitespace-nowrap border border-gray-300 px-2 py-2 text-right font-semibold">
                                    {moneda(importes.pagoBruto)}
                                  </td>
                                  <td className="border border-gray-300 px-2 py-2 text-right print:hidden">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={datos.galones || ''}
                                      onChange={(e) =>
                                        actualizarCombustible(
                                          op.id,
                                          'galones',
                                          Math.max(0, numero(e.target.value))
                                        )
                                      }
                                      className="w-20 rounded border border-gray-300 px-1 py-1"
                                    />
                                  </td>
                                  <td className="border border-gray-300 px-2 py-2 text-right print:hidden">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={datos.precioGalon || ''}
                                      onChange={(e) =>
                                        actualizarCombustible(
                                          op.id,
                                          'precioGalon',
                                          Math.max(0, numero(e.target.value))
                                        )
                                      }
                                      className="w-24 rounded border border-gray-300 px-1 py-1"
                                    />
                                  </td>
                                  <td className="whitespace-nowrap border border-gray-300 px-2 py-2 text-right">
                                    <span className="hidden print:inline">
                                      {moneda(descuentoCombustible)}
                                    </span>
                                    <span className="print:hidden">
                                      {moneda(descuentoCombustible)}
                                    </span>
                                  </td>
                                  <td className="whitespace-nowrap border border-gray-300 px-2 py-2 text-right font-bold">
                                    {moneda(pagoNeto)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-gray-50 p-3 text-xs sm:grid-cols-3">
                        <p>Viajes: <strong>{registros.length}</strong></p>
                        <p>Bruto servicios: <strong>{moneda(resumen.bruto)}</strong></p>
                        <p>Descuentos: <strong>{moneda(resumen.descuentos)}</strong></p>
                        <p>Neto servicios: <strong>{moneda(resumen.neto)}</strong></p>
                        <p>Pago bruto: <strong>{moneda(resumen.pagoBruto)}</strong></p>
                        <p>Combustible: <strong>{moneda(resumen.combustible)}</strong></p>
                        <p className="col-span-2 text-sm text-green-800 sm:col-span-3">
                          Pago neto al transportista: <strong>{moneda(resumen.pagoNeto)}</strong>
                        </p>
                      </div>
                    </section>
                  );
                })
              )}

              <section className="mt-8 border-t-2 border-[#183451] pt-5">
                <h3 className="mb-4 text-lg font-bold text-[#183451]">
                  RESUMEN GENERAL
                </h3>

                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <p>Total de viajes: <strong>{operacionesFiltradas.length}</strong></p>
                  <p>Transportistas: <strong>{grupos.length}</strong></p>
                  <p>Bruto de servicios: <strong>{moneda(resumenGeneral.bruto)}</strong></p>
                  <p>Descuentos: <strong>{moneda(resumenGeneral.descuentos)}</strong></p>
                  <p>Neto de servicios: <strong>{moneda(resumenGeneral.neto)}</strong></p>
                  <p>Pago bruto a transportistas: <strong>{moneda(resumenGeneral.pagoBruto)}</strong></p>
                  <p>Combustible: <strong>{moneda(resumenGeneral.combustible)}</strong></p>
                  <p>Pago neto a transportistas: <strong>{moneda(resumenGeneral.pagoNeto)}</strong></p>
                  <p className="font-bold text-[#183451]">
                    Balance general: {moneda(resumenGeneral.neto - resumenGeneral.pagoBruto)}
                  </p>
                </div>

                {resumenGeneral.sinTarifa > 0 && (
                  <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                    Hay {resumenGeneral.sinTarifa} operación(es) sin tarifa coincidente. Sus importes de servicio no están incluidos en los cálculos.
                  </p>
                )}
              </section>
            </div>
          </>
        )}
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm;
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

          input {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
