
'use client';

import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  ClipboardList,
  Users,
  Truck,
  Wallet,
  Fuel,
  ReceiptText,
  ChartNoAxesCombined,
} from 'lucide-react';

const secciones = [
  {
    titulo: 'Detalle diario de transporte',
    descripcion: 'Consulta los viajes propios, asigna camiones y conductores y controla los resultados de cada operación.',
    icono: ClipboardList,
    ruta: '/transporte/detalle-diario',
    numero: '01',
  },
  {
    titulo: 'Conductores',
    descripcion: 'Registro y administración de los conductores de tu transporte.',
    icono: Users,
    ruta: '/transporte/conductores',
    numero: '02',
  },
  {
    titulo: 'Camiones',
    descripcion: 'Registro y administración de camiones, placas y rótulos.',
    icono: Truck,
    ruta: '/transporte/camiones',
    numero: '03',
  },
  {
    titulo: 'Nómina',
    descripcion: 'Control de pagos, acumulados y pendientes de los conductores.',
    icono: Wallet,
    ruta: '/transporte/nomina',
    numero: '04',
  },
  {
    titulo: 'Combustible',
    descripcion: 'Registro y control de compras y consumos de combustible.',
    icono: Fuel,
    ruta: '/transporte/combustible',
    numero: '05',
  },
  {
    titulo: 'Gastos',
    descripcion: 'Administración de gastos del transporte, gastos de nómina y registros manuales.',
    icono: ReceiptText,
    ruta: '/transporte/gastos',
    numero: '06',
  },
  {
    titulo: 'Reportes',
    descripcion: 'Consulta de ingresos, gastos y resultados generales del transporte.',
    icono: ChartNoAxesCombined,
    ruta: '/transporte/reportes',
    numero: '07',
  },
];

export default function TransportePage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[#f4f6fa] p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <button
          onClick={() => router.push('/')}
          className="mb-9 inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition-all hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
        >
          <ArrowLeft size={17} />
          Volver al panel principal
        </button>

        <div className="relative mb-9 overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-sm md:p-9">
          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-blue-50/80 blur-2xl" />
          <div className="absolute -bottom-24 right-48 h-48 w-48 rounded-full bg-indigo-50/70 blur-2xl" />

          <div className="relative">
            <div className="mb-4 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-600" />
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
                Sistema de Logística y Transporte
              </p>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
              TRANSPORTE
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500 md:text-base">
              Administración y control operativo y contable de tu transporte propio.
            </p>

            <div className="mt-6 h-1 w-16 rounded-full bg-blue-700" />
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Módulos de transporte
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Selecciona el área que deseas administrar.
            </p>
          </div>

          <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
            7 módulos
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {secciones.map((seccion) => {
            const Icono = seccion.icono;

            return (
              <button
                key={seccion.ruta}
                onClick={() => router.push(seccion.ruta)}
                className="group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 text-left shadow-[0_2px_8px_rgba(15,23,42,0.03)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)]"
              >
                <div className="absolute left-0 top-0 h-1 w-0 bg-blue-700 transition-all duration-300 group-hover:w-full" />

                <div className="mb-6 flex items-center justify-between">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-700 transition-all duration-300 group-hover:border-blue-700 group-hover:from-blue-700 group-hover:to-blue-800 group-hover:text-white">
                    <Icono size={25} strokeWidth={1.8} />
                  </div>

                  <span className="text-sm font-bold tracking-widest text-slate-300 transition-colors group-hover:text-blue-600">
                    {seccion.numero}
                  </span>
                </div>

                <h3 className="text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-blue-800">
                  {seccion.titulo}
                </h3>

                <p className="mt-2 min-h-[52px] text-sm leading-6 text-slate-500">
                  {seccion.descripcion}
                </p>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-sm font-bold text-blue-700">
                    Abrir sección
                  </span>

                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition-all group-hover:bg-blue-700 group-hover:text-white">
                    <ArrowUpRight size={17} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

      </div>
    </main>
  );
}
