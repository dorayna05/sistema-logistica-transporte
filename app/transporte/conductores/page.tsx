
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Eye,
  UserRound,
  AlertTriangle,
  CalendarClock,
  ShieldCheck,
} from 'lucide-react';

type Conductor = {
  id: number;
  nombre: string;
  cedula: string;
  carnet: string;
  tipoLicencia: string;
  fechaIngreso: string;
  buenaConducta: string;
  vencimientoCarnet?: string;
  vencimientoLicencia?: string;
};

const CLAVE_CONDUCTORES = 'sistema-transporte-conductores-v1';

const FORMULARIO_VACIO = {
  nombre: '',
  cedula: '',
  carnet: '',
  tipoLicencia: '',
  fechaIngreso: '',
  buenaConducta: '',
  vencimientoCarnet: '',
  vencimientoLicencia: '',
};

function diasParaVencer(fecha: string): number | null {
  if (!fecha) return null;

  const [anio, mes, dia] = fecha.split('-').map(Number);
  const vencimiento = new Date(anio, mes - 1, dia);
  const hoy = new Date();

  hoy.setHours(0, 0, 0, 0);
  vencimiento.setHours(0, 0, 0, 0);

  return Math.round(
    (vencimiento.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24)
  );
}

function estadoDocumento(fecha: string) {
  const dias = diasParaVencer(fecha);

  if (dias === null) {
    return { texto: 'Sin fecha', tipo: 'sin-fecha' };
  }

  if (dias < 0) {
    return { texto: 'Vencido', tipo: 'vencido' };
  }

  if (dias <= 5) {
    return {
      texto: dias === 0 ? 'Vence hoy' : `Vence en ${dias} día(s)`,
      tipo: 'proximo',
    };
  }

  return { texto: 'Vigente', tipo: 'vigente' };
}

function formatoFecha(valor: string) {
  if (!valor) return '—';

  const [anio, mes, dia] = valor.split('-').map(Number);

  if (!anio || !mes || !dia) return valor;

  return new Intl.DateTimeFormat('es-DO').format(
    new Date(anio, mes - 1, dia)
  );
}

export default function ConductoresTransportePage() {
  const router = useRouter();

  const [conductores, setConductores] = useState<Conductor[]>([]);
  const [datosCargados, setDatosCargados] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [conductorDetalle, setConductorDetalle] = useState<Conductor | null>(null);

  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);

  useEffect(() => {
    try {
      const guardados = localStorage.getItem(CLAVE_CONDUCTORES);

      if (guardados) {
        setConductores(JSON.parse(guardados) as Conductor[]);
      }
    } catch (error) {
      console.error('Error al cargar conductores:', error);
    } finally {
      setDatosCargados(true);
    }
  }, []);

  useEffect(() => {
    if (!datosCargados) return;

    try {
      localStorage.setItem(
        CLAVE_CONDUCTORES,
        JSON.stringify(conductores)
      );
    } catch (error) {
      console.error('Error al guardar conductores:', error);
    }
  }, [conductores, datosCargados]);

  function cambiarCampo(campo: keyof typeof FORMULARIO_VACIO, valor: string) {
    setFormulario((actual) => ({
      ...actual,
      [campo]: valor,
    }));
  }

  function abrirNuevo() {
    setFormulario({ ...FORMULARIO_VACIO });
    setEditandoId(null);
    setMostrarFormulario(true);
  }

  function abrirEdicion(conductor: Conductor) {
    setFormulario({
      nombre: conductor.nombre || '',
      cedula: conductor.cedula || '',
      carnet: conductor.carnet || '',
      tipoLicencia: conductor.tipoLicencia || '',
      fechaIngreso: conductor.fechaIngreso || '',
      buenaConducta: conductor.buenaConducta || '',
      vencimientoCarnet: conductor.vencimientoCarnet || '',
      vencimientoLicencia: conductor.vencimientoLicencia || '',
    });

    setEditandoId(conductor.id);
    setMostrarFormulario(true);
    setConductorDetalle(null);
  }

  function cerrarFormulario() {
    setFormulario({ ...FORMULARIO_VACIO });
    setEditandoId(null);
    setMostrarFormulario(false);
  }

  function guardarConductor(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const nuevoConductor: Conductor = {
      id: editandoId ?? Date.now(),
      nombre: formulario.nombre.trim(),
      cedula: formulario.cedula.trim(),
      carnet: formulario.carnet.trim(),
      tipoLicencia: formulario.tipoLicencia.trim(),
      fechaIngreso: formulario.fechaIngreso,
      buenaConducta: formulario.buenaConducta.trim(),
      vencimientoCarnet: formulario.vencimientoCarnet,
      vencimientoLicencia: formulario.vencimientoLicencia,
    };

    if (editandoId !== null) {
      setConductores((actuales) =>
        actuales.map((conductor) =>
          conductor.id === editandoId ? nuevoConductor : conductor
        )
      );
    } else {
      setConductores((actuales) => [nuevoConductor, ...actuales]);
    }

    cerrarFormulario();
  }

  function eliminarConductor(id: number) {
    if (confirm('¿Deseas eliminar este conductor?')) {
      setConductores((actuales) =>
        actuales.filter((conductor) => conductor.id !== id)
      );

      if (conductorDetalle?.id === id) {
        setConductorDetalle(null);
      }
    }
  }

  const conductoresFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    if (!termino) return conductores;

    return conductores.filter((conductor) =>
      [
        conductor.nombre,
        conductor.cedula,
        conductor.carnet,
        conductor.tipoLicencia,
        conductor.fechaIngreso,
        conductor.buenaConducta,
        conductor.vencimientoCarnet,
        conductor.vencimientoLicencia,
      ]
        .join(' ')
        .toLowerCase()
        .includes(termino)
    );
  }, [conductores, busqueda]);

  const alertas = conductores.flatMap((conductor) => {
    const documentos = [
      {
        nombre: 'Carnet',
        fecha: conductor.vencimientoCarnet || '',
      },
      {
        nombre: 'Licencia',
        fecha: conductor.vencimientoLicencia || '',
      },
    ];

    return documentos
      .map((documento) => ({
        conductor: conductor.nombre || 'Conductor sin nombre',
        documento: documento.nombre,
        fecha: documento.fecha,
        estado: estadoDocumento(documento.fecha),
      }))
      .filter(
        (item) =>
          item.estado.tipo === 'vencido' ||
          item.estado.tipo === 'proximo'
      );
  });

  const documentosVencidos = alertas.filter(
    (alerta) => alerta.estado.tipo === 'vencido'
  ).length;

  const documentosPorVencer = alertas.filter(
    (alerta) => alerta.estado.tipo === 'proximo'
  ).length;

  function etiquetaEstado(fecha: string) {
    const estado = estadoDocumento(fecha);

    if (estado.tipo === 'vencido') {
      return (
        <span className="inline-flex rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
          {estado.texto}
        </span>
      );
    }

    if (estado.tipo === 'proximo') {
      return (
        <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
          {estado.texto}
        </span>
      );
    }

    if (estado.tipo === 'vigente') {
      return (
        <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
          Vigente
        </span>
      );
    }

    return <span className="text-slate-400">Sin fecha</span>;
  }

  return (
    <main className="min-h-screen bg-slate-100 p-5 md:p-8">
      <div className="mx-auto max-w-7xl">

        <button
          type="button"
          onClick={() => router.push('/transporte')}
          className="mb-6 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft size={18} />
          Volver a Transporte
        </button>

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-blue-700">
              <Users size={20} />
              <span className="text-sm font-semibold uppercase tracking-wider">
                Módulo de Transporte
              </span>
            </div>

            <h1 className="text-3xl font-bold text-slate-900">
              Conductores
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Registro y control de los conductores del transporte propio.
            </p>
          </div>

          <button
            type="button"
            onClick={abrirNuevo}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
          >
            <Plus size={19} />
            Registrar conductor
          </button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Users size={21} />
              </div>
              <p className="text-sm text-slate-500">
                Conductores registrados
              </p>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {conductores.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <CalendarClock size={21} />
              </div>
              <p className="text-sm text-slate-500">
                Documentos por vencer
              </p>
            </div>
            <p className="mt-3 text-3xl font-bold text-amber-600">
              {documentosPorVencer}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <AlertTriangle size={21} />
              </div>
              <p className="text-sm text-slate-500">
                Documentos vencidos
              </p>
            </div>
            <p className="mt-3 text-3xl font-bold text-red-600">
              {documentosVencidos}
            </p>
          </div>
        </div>

        {alertas.length > 0 && (
          <section className="mb-6 rounded-2xl border border-amber-200 bg-white p-5 shadow-sm md:p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <AlertTriangle size={21} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Alertas de documentos
                </h2>
                <p className="text-sm text-slate-500">
                  Documentos que necesitan atención.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {alertas.map((alerta, indice) => (
                <div
                  key={`${alerta.conductor}-${alerta.documento}-${indice}`}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      {alerta.conductor}
                    </p>
                    <p className="text-sm text-slate-500">
                      {alerta.documento} · Vencimiento:{' '}
                      {formatoFecha(alerta.fecha)}
                    </p>
                  </div>
                  {etiquetaEstado(alerta.fecha)}
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Users size={21} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Conductores registrados
                </h2>
                <p className="text-sm text-slate-500">
                  Información del personal de transporte.
                </p>
              </div>
            </div>

            <div className="relative w-full md:max-w-xs">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar conductor..."
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-4 py-3 font-semibold">Nombre</th>
                  <th className="px-4 py-3 font-semibold">Cédula</th>
                  <th className="px-4 py-3 font-semibold">Carnet</th>
                  <th className="px-4 py-3 font-semibold">Vencimiento carnet</th>
                  <th className="px-4 py-3 font-semibold">Tipo de licencia</th>
                  <th className="px-4 py-3 font-semibold">Vencimiento licencia</th>
                  <th className="px-4 py-3 font-semibold">Fecha de ingreso</th>
                  <th className="px-4 py-3 text-center font-semibold">Acciones</th>
                </tr>
              </thead>

              <tbody>
                {conductoresFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                      {busqueda
                        ? 'No se encontraron conductores.'
                        : 'No hay conductores registrados.'}
                    </td>
                  </tr>
                ) : (
                  conductoresFiltrados.map((conductor) => (
                    <tr
                      key={conductor.id}
                      className="border-b border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {conductor.nombre || '—'}
                      </td>
                      <td className="px-4 py-3">{conductor.cedula || '—'}</td>
                      <td className="px-4 py-3">{conductor.carnet || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <p>{formatoFecha(conductor.vencimientoCarnet || '')}</p>
                          {etiquetaEstado(conductor.vencimientoCarnet || '')}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {conductor.tipoLicencia || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <p>{formatoFecha(conductor.vencimientoLicencia || '')}</p>
                          {etiquetaEstado(conductor.vencimientoLicencia || '')}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {formatoFecha(conductor.fechaIngreso)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setConductorDetalle(conductor)}
                            title="Ver conductor"
                            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
                          >
                            <Eye size={18} />
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirEdicion(conductor)}
                            title="Editar conductor"
                            className="rounded-lg p-2 text-blue-700 transition hover:bg-blue-50"
                          >
                            <Pencil size={18} />
                          </button>
                          <button
                            type="button"
                            onClick={() => eliminarConductor(conductor.id)}
                            title="Eliminar conductor"
                            className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {mostrarFormulario && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
            <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {editandoId !== null
                      ? 'Editar conductor'
                      : 'Registrar conductor'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Puedes guardar el registro aunque falten datos.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={cerrarFormulario}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                  title="Cerrar"
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={guardarConductor} className="p-6">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Nombre
                    </label>
                    <input
                      type="text"
                      value={formulario.nombre}
                      onChange={(e) => cambiarCampo('nombre', e.target.value)}
                      placeholder="Nombre completo del conductor"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Cédula
                    </label>
                    <input
                      type="text"
                      value={formulario.cedula}
                      onChange={(e) => cambiarCampo('cedula', e.target.value)}
                      placeholder="000-0000000-0"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Carnet
                    </label>
                    <input
                      type="text"
                      value={formulario.carnet}
                      onChange={(e) => cambiarCampo('carnet', e.target.value)}
                      placeholder="Número de carnet"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Vencimiento del carnet
                    </label>
                    <input
                      type="date"
                      value={formulario.vencimientoCarnet}
                      onChange={(e) => cambiarCampo('vencimientoCarnet', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Tipo de licencia
                    </label>
                    <input
                      type="text"
                      value={formulario.tipoLicencia}
                      onChange={(e) => cambiarCampo('tipoLicencia', e.target.value)}
                      placeholder="Ej. Categoría 3"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Vencimiento de la licencia
                    </label>
                    <input
                      type="date"
                      value={formulario.vencimientoLicencia}
                      onChange={(e) => cambiarCampo('vencimientoLicencia', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Fecha de ingreso
                    </label>
                    <input
                      type="date"
                      value={formulario.fechaIngreso}
                      onChange={(e) => cambiarCampo('fechaIngreso', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Numeración del papel de buena conducta
                    </label>
                    <input
                      type="text"
                      value={formulario.buenaConducta}
                      onChange={(e) => cambiarCampo('buenaConducta', e.target.value)}
                      placeholder="Número o referencia del documento"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div className="mt-7 flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                  <button
                    type="button"
                    onClick={cerrarFormulario}
                    className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                  >
                    {editandoId !== null ? 'Guardar cambios' : 'Guardar conductor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {conductorDetalle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
            <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Información del conductor
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Datos registrados.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConductorDetalle(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={22} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">
                {[
                  ['Nombre', conductorDetalle.nombre],
                  ['Cédula', conductorDetalle.cedula],
                  ['Carnet', conductorDetalle.carnet],
                  ['Vencimiento del carnet', formatoFecha(conductorDetalle.vencimientoCarnet || '')],
                  ['Tipo de licencia', conductorDetalle.tipoLicencia],
                  ['Vencimiento de la licencia', formatoFecha(conductorDetalle.vencimientoLicencia || '')],
                  ['Fecha de ingreso', formatoFecha(conductorDetalle.fechaIngreso)],
                  ['Buena conducta', conductorDetalle.buenaConducta],
                ].map(([titulo, valor]) => (
                  <div key={titulo}>
                    <p className="text-xs font-medium text-slate-500">
                      {titulo}
                    </p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {valor || 'No especificado'}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end border-t border-slate-100 p-5">
                <button
                  type="button"
                  onClick={() => abrirEdicion(conductorDetalle)}
                  className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Editar conductor
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
