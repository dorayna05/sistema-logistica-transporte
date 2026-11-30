
'use client';

import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Users,
  Truck,
  ReceiptText,
  ClipboardList,
  UserRound,
} from 'lucide-react';

const secciones = [
  {
    titulo: 'Detalle diario',
    descripcion: 'Registro y consulta de las operaciones diarias.',
    icono: CalendarDays,
    ruta: '/logistica/detalle-diario',
  },
  {
    titulo: 'Registro de clientes y tarifas',
    descripcion: 'Clientes, servicios y tarifas acordadas.',
    icono: Users,
    ruta: '/logistica/clientes-tarifas',
  },
  {
    titulo: 'Pago por transportista',
    descripcion: 'Consulta y registro de pagos a transportistas.',
    icono: Truck,
    ruta: '/logistica/pagos-transportistas',
  },
  {
    titulo: 'Facturación por cliente',
    descripcion: 'Organización de operaciones y facturas por cliente.',
    icono: ReceiptText,
    ruta: '/logistica/facturacion-clientes',
  },
  {
    titulo: 'Asignar viaje',
    descripcion: 'Preparación y envío de los datos de cada viaje.',
    icono: ClipboardList,
    ruta: '/logistica/asignar-viaje',
  },
  {
    titulo: 'Registro de transportistas',
    descripcion: 'Transportistas, camiones y conductores.',
    icono: UserRound,
    ruta: '/logistica/transportistas',
  },
];

export default function LogisticaPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">
        <button
          onClick={() => router.push('/')}
          className="mb-8 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft size={18} />
          Volver al panel principal
        </button>

        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-blue-700">
            Sistema de Logística y Transporte
          </p>

          <h1 className="text-3xl font-bold text-slate-900">
            LOGÍSTICA
          </h1>

          <p className="mt-2 text-slate-500">
            Administración y control de las operaciones logísticas.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {secciones.map((seccion) => {
            const Icono = seccion.icono;

            return (
              <button
                key={seccion.ruta}
                onClick={() => router.push(seccion.ruta)}
                className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">
                  <Icono size={24} />
                </div>

                <h2 className="text-lg font-bold text-slate-900">
                  {seccion.titulo}
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {seccion.descripcion}
                </p>

                <div className="mt-5 text-sm font-semibold text-blue-700">
                  Abrir sección →
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
