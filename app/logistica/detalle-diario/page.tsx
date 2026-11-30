
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Search,
  Plus,
  Trash2,
  ClipboardList,
  X,
  Pencil,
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

export default function DetalleDiarioPage() {
  const router = useRouter();

  const [operaciones, setOperaciones] = useState<Operacion[]>([]);
  const [datosCargados, setDatosCargados] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  // La fecha se establece en el navegador, no durante el prerenderizado.
  const [fecha, setFecha] = useState('');

  const [cliente, setCliente] = useState('');
  const [tipoServicio, setTipoServicio] = useState('Viaje');
  const [contenedor, setContenedor] = useState('');
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [transportista, setTransportista] = useState('');

  useEffect(() => {
    setFecha(new Date().toLocaleDateString('en-CA'));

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

  useEffect(() => {
    if (!datosCargados) return;

    try {
      localStorage.setItem(
        CLAVE_OPERACIONES,
        JSON.stringify(operaciones)
      );
    } catch (error) {
      console.error('No se pudieron guardar las operaciones:', error);
    }
  }, [operaciones, datosCargados]);

  function limpiarFormulario() {
    setFecha(new Date().toLocaleDateString('en-CA'));
    setCliente('');
    setTipoServicio('Viaje');
    setContenedor('');
    setOrigen('');
    setDestino('');
    setTransportista('');
    setEditandoId(null);
  }

  function cancelarRegistro() {
    limpiarFormulario();
    setMostrarFormulario(false);
  }

  function abrirEdicion(operacion: Operacion) {
    setEditandoId(operacion.id);
    setFecha(operacion.fecha);
    setCliente(operacion.cliente);
    setTipoServicio(operacion.tipoServicio);
    setContenedor(operacion.contenedor);
    setOrigen(operacion.origen);
    setDestino(operacion.destino);
    setTransportista(operacion.transportista);
    setMostrarFormulario(true);
  }

  function registrarOperacion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (
      !fecha ||
      !cliente.trim() ||
      !tipoServicio ||
      !contenedor.trim() ||
      !origen.trim() ||
      !destino.trim() ||
      !transportista.trim()
    ) {
      alert('Completa todos los campos antes de registrar.');
      return;
    }

    const nuevaOperacion: Operacion = {
      id: editandoId ?? Date.now(),
      fecha,
      cliente: cliente.trim(),
      tipoServicio,
      contenedor: contenedor.trim(),
      origen: origen.trim(),
      destino: destino.trim(),
      transportista: transportista.trim(),
    };

    if (editandoId !== null) {
      setOperaciones((actuales) =>
        actuales.map((operacion) =>
          operacion.id === editandoId ? nuevaOperacion : operacion
        )
      );
    } else {
      setOperaciones((actuales) => [nuevaOperacion, ...actuales]);
    }

    cancelarRegistro();
  }

  function eliminarOperacion(id: number) {
    if (confirm('¿Deseas eliminar esta operación?')) {
      setOperaciones((actuales) =>
        actuales.filter((operacion) => operacion.id !== id)
      );
    }
  }

  const operacionesFiltradas = useMemo(() => {
    const termino = busqueda.toLowerCase().trim();

    if (!termino) return operaciones;

    return operaciones.filter((operacion) =>
      [
        operacion.fecha,
        operacion.cliente,
        operacion.tipoServicio,
        operacion.contenedor,
        operacion.origen,
        operacion.destino,
        operacion.transportista,
      ]
        .join(' ')
        .toLowerCase()
        .includes(termino)
    );
  }, [operaciones, busqueda]);

  const formatoFecha = (valor: string) => {
    if (!valor) return '';

    const [anio, mes, dia] = valor.split('-').map(Number);
    const fechaLocal = new Date(anio, mes - 1, dia);

    return new Intl.DateTimeFormat('es-DO', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    }).format(fechaLocal);
  };

  return (
    <main className="min-h-screen bg-slate-100 p-5 md:p-8">
      <div className="mx-auto max-w-7xl">

        <button
          onClick={() => router.push('/logistica')}
          className="mb-6 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={18} />
          Volver a Logística
        </button>

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-blue-700">
              <CalendarDays size={20} />
              <span className="text-sm font-semibold uppercase tracking-wider">
                Módulo de Logística
              </span>
            </div>

            <h1 className="text-3xl font-bold text-slate-900">
              Detalle diario
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Registro y control de las operaciones diarias.
            </p>
          </div>

          <button
            onClick={() => {
              limpiarFormulario();
              setMostrarFormulario(true);
            }}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
          >
            <Plus size={19} />
            Registrar operación
          </button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Operaciones registradas</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {operaciones.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Operaciones encontradas</p>
            <p className="mt-2 text-3xl font-bold text-blue-700">
              {operacionesFiltradas.length}
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <ClipboardList size={21} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Operaciones registradas
                </h2>
                <p className="text-sm text-slate-500">
                  Historial de operaciones diarias.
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
                placeholder="Buscar operación..."
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-4 py-3 font-semibold">Fecha</th>
                  <th className="px-4 py-3 font-semibold">Cliente</th>
                  <th className="px-4 py-3 font-semibold">Servicio</th>
                  <th className="px-4 py-3 font-semibold">Contenedor</th>
                  <th className="px-4 py-3 font-semibold">Origen</th>
                  <th className="px-4 py-3 font-semibold">Destino</th>
                  <th className="px-4 py-3 font-semibold">Transportista</th>
                  <th className="px-4 py-3 text-center font-semibold">Acciones</th>
                </tr>
              </thead>

              <tbody>
                {operacionesFiltradas.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-12 text-center text-slate-400"
                    >
                      No hay operaciones registradas.
                    </td>
                  </tr>
                ) : (
                  operacionesFiltradas.map((operacion) => (
                    <tr
                      key={operacion.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        {formatoFecha(operacion.fecha)}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {operacion.cliente}
                      </td>
                      <td className="px-4 py-3">{operacion.tipoServicio}</td>
                      <td className="px-4 py-3">{operacion.contenedor}</td>
                      <td className="px-4 py-3">{operacion.origen}</td>
                      <td className="px-4 py-3">{operacion.destino}</td>
                      <td className="px-4 py-3">{operacion.transportista}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => abrirEdicion(operacion)}
                            title="Editar operación"
                            className="rounded-lg p-2 text-blue-700 transition hover:bg-blue-50"
                          >
                            <Pencil size={18} />
                          </button>

                          <button
                            type="button"
                            onClick={() => eliminarOperacion(operacion.id)}
                            title="Eliminar operación"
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
            <div className="my-auto w-full max-w-4xl rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {editandoId !== null
                      ? 'Editar operación'
                      : 'Registrar operación'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Completa los datos de la operación diaria.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={cancelarRegistro}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  title="Cerrar"
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={registrarOperacion} className="p-6">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Fecha
                    </label>
                    <input
                      type="date"
                      value={fecha}
                      onChange={(e) => setFecha(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Cliente
                    </label>
                    <input
                      type="text"
                      value={cliente}
                      onChange={(e) => setCliente(e.target.value)}
                      placeholder="Nombre del cliente"
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Tipo de servicio
                    </label>
                    <select
                      value={tipoServicio}
                      onChange={(e) => setTipoServicio(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="Viaje">Viaje</option>
                      <option value="Retorno">Retorno</option>
                      <option value="Movimiento">Movimiento</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Contenedor
                    </label>
                    <input
                      type="text"
                      value={contenedor}
                      onChange={(e) => setContenedor(e.target.value)}
                      placeholder="Número de contenedor"
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Origen
                    </label>
                    <input
                      type="text"
                      value={origen}
                      onChange={(e) => setOrigen(e.target.value)}
                      placeholder="Lugar de origen"
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Destino
                    </label>
                    <input
                      type="text"
                      value={destino}
                      onChange={(e) => setDestino(e.target.value)}
                      placeholder="Lugar de destino"
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div className="md:col-span-2 xl:col-span-3">
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Transportista
                    </label>
                    <input
                      type="text"
                      value={transportista}
                      onChange={(e) => setTransportista(e.target.value)}
                      placeholder="Nombre del transportista"
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                </div>

                <div className="mt-7 flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                  <button
                    type="button"
                    onClick={cancelarRegistro}
                    className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                  >
                    {editandoId !== null ? (
                      <Pencil size={18} />
                    ) : (
                      <Plus size={18} />
                    )}
                    {editandoId !== null ? 'Guardar cambios' : 'Guardar operación'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
