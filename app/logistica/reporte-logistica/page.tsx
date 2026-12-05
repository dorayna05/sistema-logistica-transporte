
'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarDays,
  Printer,
  Truck,
  Wallet,
  Fuel,
  TrendingUp,
  Receipt,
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

type Tarifa = {
  id: number;
  cliente: string;
  tipoServicio: string;
  destino: string;
  precioBruto: number;
  descuento: number;
  montoNeto: number;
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

function fechaLocal() {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function primerDiaMes() {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  return `${anio}-${mes}-01`;
}

function leerDatos<T>(clave: string, inicial: T): T {
  try {
    const guardado = localStorage.getItem(clave);
    return guardado ? JSON.parse(guardado) as T : inicial;
  } catch {
    return inicial;
  }
}

function numero(valor: unknown): number {
  const resultado = Number(valor);
  return Number.isFinite(resultado) ? resultado : 0;
}

function normalizar(valor: string | undefined) {
  return (valor || '').trim().toLowerCase();
}

function moneda(valor: number) {
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP',
    minimumFractionDigits: 2,
  }).format(valor);
}

export default function ReporteLogisticaPage() {
  const [operaciones, setOperaciones] = useState<Operacion[]>([]);
  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [combustible, setCombustible] =
    useState<CombustibleGuardado>({});

  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  useEffect(() => {
    setFechaDesde(primerDiaMes());
    setFechaHasta(fechaLocal());

    setOperaciones(
      leerDatos<Operacion[]>(KEY_OPERACIONES, [])
    );
    setTarifas(
      leerDatos<Tarifa[]>(KEY_TARIFAS, [])
    );
    setCombustible(
      leerDatos<CombustibleGuardado>(KEY_COMBUSTIBLE, {})
    );
  }, []);

  const reporte = useMemo(() => {
    const filtradas = operaciones.filter((operacion) =>
      operacion.fecha >= fechaDesde &&
      operacion.fecha <= fechaHasta
    );

    let bruto = 0;
    let descuentos = 0;
    let neto = 0;
    let pagoBruto = 0;
    let combustibleTotal = 0;
    let sinTarifa = 0;

    filtradas.forEach((operacion) => {
      const tarifa = tarifas.find((item) =>
        normalizar(item.cliente) === normalizar(operacion.cliente) &&
        normalizar(item.tipoServicio) ===
          normalizar(operacion.tipoServicio) &&
        normalizar(item.destino) === normalizar(operacion.destino)
      );

      if (tarifa) {
        const precioBruto = numero(tarifa.precioBruto);
        const descuento = tarifa.descuento === undefined
          ? precioBruto * 0.1
          : numero(tarifa.descuento);
        const montoNeto = tarifa.montoNeto === undefined
          ? precioBruto - descuento
          : numero(tarifa.montoNeto);

        bruto += precioBruto;
        descuentos += descuento;
        neto += montoNeto;
        pagoBruto += numero(tarifa.pagoTransportista);
      } else {
        sinTarifa += 1;
      }

      const registroCombustible = combustible[String(operacion.id)];

      if (registroCombustible) {
        combustibleTotal +=
          numero(registroCombustible.galones) *
          numero(registroCombustible.precioGalon);
      }
    });

    return {
      totalViajes: filtradas.length,
      bruto,
      descuentos,
      neto,
      pagoBruto,
      combustibleTotal,
      pagoNeto: pagoBruto - combustibleTotal,
      balance: neto - pagoBruto,
      sinTarifa,
    };
  }, [operaciones, tarifas, combustible, fechaDesde, fechaHasta]);

  const barras = [
    { nombre: 'Servicios brutos', valor: reporte.bruto, color: 'bg-blue-700' },
    { nombre: 'Descuentos', valor: reporte.descuentos, color: 'bg-orange-500' },
    { nombre: 'Servicios netos', valor: reporte.neto, color: 'bg-emerald-600' },
    { nombre: 'Pago a transportistas', valor: reporte.pagoBruto, color: 'bg-indigo-600' },
    { nombre: 'Combustible', valor: reporte.combustibleTotal, color: 'bg-amber-500' },
  ];

  const maxGrafica = Math.max(
    ...barras.map((item) => item.valor),
    1
  );

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        <div className="screen-only mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/logistica"
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-800"
            >
              <ArrowLeft size={18} />
              Volver a Logística
            </Link>

            <h1 className="text-2xl font-bold text-slate-800 md:text-3xl">
              Reporte General de Logística
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Resumen de operaciones, servicios y pagos.
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#183451] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#244968]"
          >
            <Printer size={18} />
            Imprimir reporte
          </button>
        </div>

        <section className="screen-only mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-2 font-semibold text-slate-700">
            <CalendarDays size={19} />
            Filtrar por período
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-600">
                Desde
              </label>
              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-700 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-600">
                Hasta
              </label>
              <input
                type="date"
                min={fechaDesde}
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-700 outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </section>

        <section className="screen-only mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                Total de viajes
              </span>
              <Truck className="text-blue-700" size={22} />
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-800">
              {reporte.totalViajes}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                Total neto de servicios
              </span>
              <Receipt className="text-blue-700" size={22} />
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-800">
              {moneda(reporte.neto)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                Pago bruto a transportistas
              </span>
              <Wallet className="text-blue-700" size={22} />
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-800">
              {moneda(reporte.pagoBruto)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                Balance general
              </span>
              <TrendingUp className="text-blue-700" size={22} />
            </div>
            <p className={`mt-3 text-2xl font-bold ${
              reporte.balance >= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}>
              {moneda(reporte.balance)}
            </p>
          </div>
        </section>

        <section className="screen-only mb-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-5 font-bold text-slate-800">
              Resumen de servicios
            </h2>

            <div className="space-y-5">
              {barras.slice(0, 3).map((item) => (
                <div key={item.nombre}>
                  <div className="mb-2 flex justify-between gap-3 text-sm">
                    <span className="text-slate-600">{item.nombre}</span>
                    <strong className="text-slate-800">
                      {moneda(item.valor)}
                    </strong>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{
                        width: `${(item.valor / maxGrafica) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-5 font-bold text-slate-800">
              Pagos y combustible
            </h2>

            <div className="space-y-5">
              {barras.slice(3).map((item) => (
                <div key={item.nombre}>
                  <div className="mb-2 flex justify-between gap-3 text-sm">
                    <span className="text-slate-600">{item.nombre}</span>
                    <strong className="text-slate-800">
                      {moneda(item.valor)}
                    </strong>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{
                        width: `${(item.valor / maxGrafica) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="flex items-center gap-2 text-sm text-slate-600">
                  <Fuel size={17} />
                  Pago después del combustible
                </span>
                <strong className="text-slate-800">
                  {moneda(reporte.pagoNeto)}
                </strong>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-lg font-bold text-slate-800">
            Resumen del período
          </h2>

          <div className="space-y-4">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
              <span className="text-slate-600">Total de viajes</span>
              <strong>{reporte.totalViajes}</strong>
            </div>

            <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
              <span className="text-slate-600">Total bruto de servicios</span>
              <strong>{moneda(reporte.bruto)}</strong>
            </div>

            <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
              <span className="text-slate-600">Total de descuentos</span>
              <strong>{moneda(reporte.descuentos)}</strong>
            </div>

            <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
              <span className="text-slate-600">Total neto de servicios</span>
              <strong>{moneda(reporte.neto)}</strong>
            </div>

            <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
              <span className="text-slate-600">Pago bruto a transportistas</span>
              <strong>{moneda(reporte.pagoBruto)}</strong>
            </div>

            <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
              <span className="text-slate-600">Combustible</span>
              <strong>{moneda(reporte.combustibleTotal)}</strong>
            </div>

            <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
              <span className="text-slate-600">Pago neto a transportistas</span>
              <strong>{moneda(reporte.pagoNeto)}</strong>
            </div>

            <div className="flex justify-between gap-4 pt-2 text-lg">
              <span className="font-bold text-slate-800">
                Balance general
              </span>
              <strong className={
                reporte.balance >= 0 ? 'text-emerald-700' : 'text-red-600'
              }>
                {moneda(reporte.balance)}
              </strong>
            </div>
          </div>

          {reporte.sinTarifa > 0 && (
            <p className="screen-only mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              Hay {reporte.sinTarifa} operación(es) sin una tarifa coincidente.
              Sus importes no están incluidos en los totales.
            </p>
          )}
        </section>

        <style jsx global>{`
          @media print {
            @page {
              size: A4;
              margin: 15mm;
            }

            body {
              background: white !important;
            }

            .screen-only {
              display: none !important;
            }

            .print-only {
              display: block !important;
            }

            main {
              min-height: auto !important;
              padding: 0 !important;
              background: white !important;
            }

            main > div {
              max-width: none !important;
            }

            section {
              box-shadow: none !important;
              break-inside: avoid;
            }
          }
        `}</style>
      </div>
    </main>
  );
}
