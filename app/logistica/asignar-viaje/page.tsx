
'use client';

import { useEffect, useMemo, useState } from 'react';

type Camion = {
  id: string;
  rotulo: string;
  placa: string;
};

type Conductor = {
  id: string;
  nombre: string;
  carnet: string;
  cedula: string;
  celular: string;
};

type Transportista = {
  id: string;
  nombre: string;
  camiones: Camion[];
  conductores: Conductor[];
};

type Operacion = {
  id: string;
  fecha?: string;
  cliente?: string;
  tipoServicio?: string;
  contenedor?: string;
  origen?: string;
  destino?: string;
  transportista?: string;
};

type Asignacion = {
  operacionId: string;
  transportistaId: string;
  camionId: string;
  conductorId: string;
};

const KEY_TRANSPORTISTAS = 'sistema-logistica-transportistas-v1';
const KEY_OPERACIONES = 'sistema-logistica-detalle-diario-v1';
const KEY_ASIGNACIONES = 'sistema-logistica-asignaciones-v1';

export default function AsignarViajePage() {
  const [transportistas, setTransportistas] = useState<Transportista[]>([]);
  const [operaciones, setOperaciones] = useState<Operacion[]>([]);
  const [asignaciones, setAsignaciones] = useState<Asignacion[]>([]);

  const [clienteFiltro, setClienteFiltro] = useState('');
  const [contenedorFiltro, setContenedorFiltro] = useState('');
  const [transportistaFiltro, setTransportistaFiltro] = useState('');

  useEffect(() => {
    try {
      const t = localStorage.getItem(KEY_TRANSPORTISTAS);
      const o = localStorage.getItem(KEY_OPERACIONES);
      const a = localStorage.getItem(KEY_ASIGNACIONES);

      if (t) setTransportistas(JSON.parse(t));
      if (o) setOperaciones(JSON.parse(o));
      if (a) setAsignaciones(JSON.parse(a));
    } catch {
      console.error('No se pudieron cargar los registros.');
    }
  }, []);

  function guardarAsignaciones(datos: Asignacion[]) {
    setAsignaciones(datos);
    localStorage.setItem(KEY_ASIGNACIONES, JSON.stringify(datos));
  }

  const transportistaSeleccionado = transportistas.find(
    (t) =>
      t.nombre.trim().toLowerCase() ===
      transportistaFiltro.trim().toLowerCase()
  );

  const clientes = useMemo(
    () =>
      [...new Set(operaciones.map((o) => o.cliente).filter(Boolean))] as string[],
    [operaciones]
  );

  const transportistasDeViajes = useMemo(
    () => [
      ...new Set(operaciones.map((o) => o.transportista).filter(Boolean)),
    ] as string[],
    [operaciones]
  );

  const operacionesFiltradas = operaciones.filter((o) => {
    const coincideCliente = !clienteFiltro || o.cliente === clienteFiltro;

    const coincideContenedor =
      !contenedorFiltro ||
      (o.contenedor || '').toLowerCase().includes(contenedorFiltro.toLowerCase());

    const coincideTransportista =
      !transportistaFiltro || o.transportista === transportistaFiltro;

    return coincideCliente && coincideContenedor && coincideTransportista;
  });

  function asignar(
    operacion: Operacion,
    camionId: string,
    conductorId: string
  ) {
    if (!transportistaSeleccionado || !camionId || !conductorId) {
      alert('Selecciona el transportista, el camión y el conductor.');
      return;
    }

    const nueva: Asignacion = {
      operacionId: operacion.id,
      transportistaId: transportistaSeleccionado.id,
      camionId,
      conductorId,
    };

    const otras = asignaciones.filter((a) => a.operacionId !== operacion.id);
    guardarAsignaciones([...otras, nueva]);

    alert('Asignación guardada correctamente.');
  }

  function obtenerAsignacion(operacionId: string) {
    return asignaciones.find((a) => a.operacionId === operacionId);
  }

  function compartirWhatsApp(operacion: Operacion) {
    const asignacion = obtenerAsignacion(operacion.id);

    if (!asignacion) {
      alert('Primero guarda la asignación del viaje.');
      return;
    }

    const transportista = transportistas.find(
      (t) => t.id === asignacion.transportistaId
    );

    const camion = transportista?.camiones.find(
      (c) => c.id === asignacion.camionId
    );

    const conductor = transportista?.conductores.find(
      (c) => c.id === asignacion.conductorId
    );

    if (!transportista || !camion || !conductor) {
      alert('No se encontraron todos los datos de la asignación.');
      return;
    }

    const mensaje = [
      `Nombre: ${conductor.nombre}`,
      `Cédula: ${conductor.cedula}`,
      `Carnet: ${conductor.carnet}`,
      `Cel.: ${conductor.celular}`,
      `Placa: ${camion.placa}`,
      `Rótulo: ${camion.rotulo}`,
      `Contenedor: ${operacion.contenedor || ''}`,
    ].join('\n');

    window.open(
      `https://wa.me/?text=${encodeURIComponent(mensaje)}`,
      '_blank'
    );
  }

  const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100';

  const labelClass =
    'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500';

  const buttonClass =
    'inline-flex items-center justify-center rounded-lg bg-[#183451] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#244866]';

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-4 font-sans text-slate-800 md:p-7">
      <div className="mx-auto max-w-7xl space-y-6">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#183451]">
              Asignar viaje
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Asignación de camiones y conductores a viajes registrados
            </p>
          </div>
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-[#183451]">
              Buscar viajes registrados
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Utiliza los filtros para localizar los viajes que deseas asignar.
            </p>
          </div>

          <div className="grid gap-4 p-5 md:grid-cols-3">
            <div>
              <label className={labelClass}>Cliente</label>
              <select
                className={inputClass}
                value={clienteFiltro}
                onChange={(e) => setClienteFiltro(e.target.value)}
              >
                <option value="">Todos los clientes</option>
                {clientes.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Contenedor</label>
              <input
                className={inputClass}
                value={contenedorFiltro}
                onChange={(e) => setContenedorFiltro(e.target.value)}
                placeholder="Buscar contenedor"
              />
            </div>

            <div>
              <label className={labelClass}>Transportista</label>
              <select
                className={inputClass}
                value={transportistaFiltro}
                onChange={(e) => setTransportistaFiltro(e.target.value)}
              >
                <option value="">Seleccionar transportista</option>
                {transportistasDeViajes.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {!transportistaFiltro && (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center">
            <p className="text-sm font-medium text-slate-600">
              Selecciona un transportista para mostrar sus viajes y elegir sus camiones y conductores.
            </p>
          </div>
        )}

        {transportistaFiltro && !transportistaSeleccionado && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
            <p className="text-sm text-amber-800">
              El transportista «{transportistaFiltro}» no tiene datos disponibles en los registros consultados.
            </p>
          </div>
        )}

        {transportistaSeleccionado && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[#183451]">
                  Viajes de {transportistaSeleccionado.nombre}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Selecciona un camión y un conductor para cada viaje.
                </p>
              </div>
              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                {operacionesFiltradas.length} viajes
              </span>
            </div>

            {operacionesFiltradas.length === 0 && (
              <p className="px-5 py-10 text-center text-sm text-slate-500">
                No hay viajes que coincidan con los filtros.
              </p>
            )}

            {operacionesFiltradas.length > 0 && (
              <div className="divide-y divide-slate-100">
                {operacionesFiltradas.map((o) => {
                  const asignacion = obtenerAsignacion(o.id);
                  const camionActual =
                    asignacion?.transportistaId === transportistaSeleccionado.id
                      ? asignacion.camionId
                      : '';
                  const conductorActual =
                    asignacion?.transportistaId === transportistaSeleccionado.id
                      ? asignacion.conductorId
                      : '';

                  return (
                    <ViajeAsignacion
                      key={o.id}
                      operacion={o}
                      transportista={transportistaSeleccionado}
                      camionInicial={camionActual}
                      conductorInicial={conductorActual}
                      inputClass={inputClass}
                      labelClass={labelClass}
                      buttonClass={buttonClass}
                      onGuardar={asignar}
                      onCompartir={compartirWhatsApp}
                      asignado={!!camionActual && !!conductorActual}
                    />
                  );
                })}
              </div>
            )}
          </section>
        )}

        {!transportistaFiltro && operaciones.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center">
            <p className="text-sm text-slate-500">
              No hay operaciones registradas en Detalle diario.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

function ViajeAsignacion({
  operacion,
  transportista,
  camionInicial,
  conductorInicial,
  inputClass,
  labelClass,
  buttonClass,
  onGuardar,
  onCompartir,
  asignado,
}: {
  operacion: Operacion;
  transportista: Transportista;
  camionInicial: string;
  conductorInicial: string;
  inputClass: string;
  labelClass: string;
  buttonClass: string;
  onGuardar: (operacion: Operacion, camionId: string, conductorId: string) => void;
  onCompartir: (operacion: Operacion) => void;
  asignado: boolean;
}) {
  const [camionId, setCamionId] = useState(camionInicial);
  const [conductorId, setConductorId] = useState(conductorInicial);

  useEffect(() => {
    setCamionId(camionInicial);
    setConductorId(conductorInicial);
  }, [camionInicial, conductorInicial]);

  return (
    <div className="px-5 py-5 transition hover:bg-slate-50/70">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Contenedor
          </p>
          <p className="mt-1 text-lg font-bold text-[#183451]">
            {operacion.contenedor || '—'}
          </p>
        </div>
        {asignado && (
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            Asignación guardada
          </span>
        )}
      </div>

      <div className="grid gap-x-6 gap-y-4 border-b border-slate-100 pb-5 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="text-xs font-medium text-slate-400">Fecha</p>
          <p className="mt-1 text-sm font-semibold text-slate-700">
            {operacion.fecha || '—'}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-400">Cliente</p>
          <p className="mt-1 text-sm font-semibold text-slate-700">
            {operacion.cliente || '—'}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-400">Tipo de servicio</p>
          <p className="mt-1 text-sm font-semibold text-slate-700">
            {operacion.tipoServicio || '—'}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-400">Origen</p>
          <p className="mt-1 text-sm font-semibold text-slate-700">
            {operacion.origen || '—'}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-400">Destino</p>
          <p className="mt-1 text-sm font-semibold text-slate-700">
            {operacion.destino || '—'}
          </p>
        </div>
      </div>

      <div className="grid gap-4 pt-5 md:grid-cols-2">
        <div>
          <label className={labelClass}>Camión</label>
          <select
            className={inputClass}
            value={camionId}
            onChange={(e) => setCamionId(e.target.value)}
          >
            <option value="">Seleccionar camión</option>
            {transportista.camiones.map((c) => (
              <option key={c.id} value={c.id}>
                {c.rotulo} — {c.placa}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>Conductor</label>
          <select
            className={inputClass}
            value={conductorId}
            onChange={(e) => setConductorId(e.target.value)}
          >
            <option value="">Seleccionar conductor</option>
            {transportista.conductores.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} — {c.carnet}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          className={buttonClass}
          onClick={() => onGuardar(operacion, camionId, conductorId)}
        >
          Guardar asignación
        </button>

        {asignado && (
          <button
            className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
            onClick={() => onCompartir(operacion)}
          >
            Compartir por WhatsApp
          </button>
        )}
      </div>
    </div>
  );
}
