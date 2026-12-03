
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Search,
  Truck,
  ClipboardList,
  Pencil,
  Trash2,
  X,
  RefreshCw,
} from 'lucide-react';

type OperacionLogistica = {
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
  cliente: string;
  tipoServicio: string;
  destino: string;
  montoNeto: number | string;
};

type ConductorRegistro = {
  id: number;
  nombre: string;
  cedula: string;
  carnet: string;
};

type CamionRegistro = {
  id: number;
  marca: string;
  modelo: string;
  placa: string;
  rotulo: string;
};

type OperacionTransporte = {
  id: number;
  idLogistica: number;
  fecha: string;
  cliente: string;
  tipoServicio: string;
  contenedor: string;
  origen: string;
  destino: string;
  precioViaje: number;
  conductor: string;
  camion: string;
  rotulo: string;
};

const CLAVE_LOGISTICA = 'sistema-logistica-detalle-diario-v1';
const CLAVE_TARIFAS = 'sistema-logistica-clientes-tarifas-v1';
const CLAVE_TRANSPORTE = 'sistema-transporte-detalle-diario-v1';
const CLAVE_CONDUCTORES = 'sistema-transporte-conductores-v1';
const CLAVE_CAMIONES = 'sistema-transporte-camiones-v1';

function normalizar(valor: string) {
  return (valor || '').trim().toLowerCase();
}

function obtenerPrecio(
  operacion: OperacionLogistica,
  tarifas: Tarifa[]
): number {
  const tarifa = tarifas.find(
    (item) =>
      normalizar(item.cliente) === normalizar(operacion.cliente) &&
      normalizar(item.tipoServicio) === normalizar(operacion.tipoServicio) &&
      normalizar(item.destino) === normalizar(operacion.destino)
  );

  if (!tarifa) return 0;

  const precio = Number(tarifa.montoNeto);
  return Number.isFinite(precio) ? precio : 0;
}

export default function DetalleDiarioTransportePage() {
  const router = useRouter();

  const [registros, setRegistros] = useState<OperacionTransporte[]>([]);
  const [operacionesLogistica, setOperacionesLogistica] = useState<
    OperacionLogistica[]
  >([]);
  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [conductores, setConductores] = useState<ConductorRegistro[]>([]);
  const [camiones, setCamiones] = useState<CamionRegistro[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [fecha, setFecha] = useState('');
  const [cliente, setCliente] = useState('');
  const [contenedor, setContenedor] = useState('');
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [tipoServicio, setTipoServicio] = useState('');
  const [precioViaje, setPrecioViaje] = useState(0);
  const [conductor, setConductor] = useState('');
  const [camion, setCamion] = useState('');
  const [rotulo, setRotulo] = useState('');

  useEffect(() => {
    try {
      const operacionesGuardadas = localStorage.getItem(CLAVE_LOGISTICA);
      const tarifasGuardadas = localStorage.getItem(CLAVE_TARIFAS);
      const transporteGuardado = localStorage.getItem(CLAVE_TRANSPORTE);
      const conductoresGuardados = localStorage.getItem(CLAVE_CONDUCTORES);
      const camionesGuardados = localStorage.getItem(CLAVE_CAMIONES);

      const operaciones = operacionesGuardadas
        ? (JSON.parse(operacionesGuardadas) as OperacionLogistica[])
        : [];

      const tarifasCargadas = tarifasGuardadas
        ? (JSON.parse(tarifasGuardadas) as Tarifa[])
        : [];

      const registrosGuardados = transporteGuardado
        ? (JSON.parse(transporteGuardado) as OperacionTransporte[])
        : [];

      const conductoresCargados = conductoresGuardados
        ? (JSON.parse(conductoresGuardados) as ConductorRegistro[])
        : [];

      const camionesCargados = camionesGuardados
        ? (JSON.parse(camionesGuardados) as CamionRegistro[])
        : [];

      const operacionesPropias = operaciones.filter(
        (operacion) =>
          normalizar(operacion.transportista) === 'propio'
      );

      const registrosActualizados = [...registrosGuardados];

      operacionesPropias.forEach((operacion) => {
        const yaExiste = registrosActualizados.some(
          (registro) => registro.idLogistica === operacion.id
        );

        if (!yaExiste) {
          registrosActualizados.unshift({
            id: Date.now() + Math.floor(Math.random() * 100000),
            idLogistica: operacion.id,
            fecha: operacion.fecha,
            cliente: operacion.cliente,
            tipoServicio: operacion.tipoServicio,
            contenedor: operacion.contenedor,
            origen: operacion.origen,
            destino: operacion.destino,
            precioViaje: obtenerPrecio(operacion, tarifasCargadas),
            conductor: '',
            camion: '',
            rotulo: '',
          });
        }
      });

      setOperacionesLogistica(operacionesPropias);
      setTarifas(tarifasCargadas);
      setRegistros(registrosActualizados);
      setConductores(conductoresCargados);
      setCamiones(camionesCargados);

      localStorage.setItem(
        CLAVE_TRANSPORTE,
        JSON.stringify(registrosActualizados)
      );
    } catch (error) {
      console.error('Error al cargar los registros:', error);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (cargando) return;

    localStorage.setItem(CLAVE_TRANSPORTE, JSON.stringify(registros));
  }, [registros, cargando]);

  function limpiarFormulario() {
    setFecha('');
    setCliente('');
    setContenedor('');
    setOrigen('');
    setDestino('');
    setTipoServicio('');
    setPrecioViaje(0);
    setConductor('');
    setCamion('');
    setRotulo('');
    setEditandoId(null);
  }

  function cancelarFormulario() {
    limpiarFormulario();
    setMostrarFormulario(false);
  }

  function abrirEdicion(registro: OperacionTransporte) {
    setEditandoId(registro.id);
    setFecha(registro.fecha);
    setCliente(registro.cliente);
    setContenedor(registro.contenedor);
    setOrigen(registro.origen);
    setDestino(registro.destino);
    setTipoServicio(registro.tipoServicio);
    setPrecioViaje(registro.precioViaje);
    setConductor(registro.conductor);

    const camionRegistrado = camiones.find(
      (item) =>
        normalizar(item.placa) === normalizar(registro.camion) ||
        normalizar(item.rotulo) === normalizar(registro.camion)
    );

    setCamion(camionRegistrado ? camionRegistrado.placa : registro.camion);
    setRotulo(camionRegistrado ? camionRegistrado.rotulo : registro.rotulo);
    setMostrarFormulario(true);
  }

  function guardarRegistro(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!conductor.trim() || !camion.trim()) {
      alert('Selecciona el conductor y el camión asignado.');
      return;
    }

    if (editandoId === null) return;

    setRegistros((actuales) =>
      actuales.map((registro) =>
        registro.id === editandoId
          ? {
              ...registro,
              conductor: conductor.trim(),
              camion: camion.trim(),
              rotulo: rotulo.trim(),
            }
          : registro
      )
    );

    cancelarFormulario();
  }

  function eliminarRegistro(id: number) {
    if (
      confirm(
        '¿Deseas eliminar este registro del Detalle diario de transporte?'
      )
    ) {
      setRegistros((actuales) =>
        actuales.filter((registro) => registro.id !== id)
      );
    }
  }

  function sincronizarOperaciones() {
    try {
      const operacionesGuardadas = localStorage.getItem(CLAVE_LOGISTICA);
      const tarifasGuardadas = localStorage.getItem(CLAVE_TARIFAS);
      const conductoresGuardados = localStorage.getItem(CLAVE_CONDUCTORES);
      const camionesGuardados = localStorage.getItem(CLAVE_CAMIONES);

      const operaciones = operacionesGuardadas
        ? (JSON.parse(operacionesGuardadas) as OperacionLogistica[])
        : [];

      const tarifasCargadas = tarifasGuardadas
        ? (JSON.parse(tarifasGuardadas) as Tarifa[])
        : [];

      const conductoresCargados = conductoresGuardados
        ? (JSON.parse(conductoresGuardados) as ConductorRegistro[])
        : [];

      const camionesCargados = camionesGuardados
        ? (JSON.parse(camionesGuardados) as CamionRegistro[])
        : [];

      const operacionesPropias = operaciones.filter(
        (operacion) =>
          normalizar(operacion.transportista) === 'propio'
      );

      let agregadas = 0;

      setRegistros((actuales) => {
        const nuevos = [...actuales];

        operacionesPropias.forEach((operacion) => {
          const yaExiste = nuevos.some(
            (registro) => registro.idLogistica === operacion.id
          );

          if (!yaExiste) {
            nuevos.unshift({
              id: Date.now() + Math.floor(Math.random() * 100000),
              idLogistica: operacion.id,
              fecha: operacion.fecha,
              cliente: operacion.cliente,
              tipoServicio: operacion.tipoServicio,
              contenedor: operacion.contenedor,
              origen: operacion.origen,
              destino: operacion.destino,
              precioViaje: obtenerPrecio(operacion, tarifasCargadas),
              conductor: '',
              camion: '',
              rotulo: '',
            });

            agregadas++;
          }
        });

        return nuevos;
      });

      setOperacionesLogistica(operacionesPropias);
      setTarifas(tarifasCargadas);
      setConductores(conductoresCargados);
      setCamiones(camionesCargados);

      alert(
        agregadas > 0
          ? `Se importaron ${agregadas} operación(es) nueva(s).`
          : 'No hay operaciones nuevas para importar.'
      );
    } catch (error) {
      console.error('Error al sincronizar:', error);
      alert('No se pudieron sincronizar las operaciones.');
    }
  }

  const registrosFiltrados = useMemo(() => {
    const termino = normalizar(busqueda);

    if (!termino) return registros;

    return registros.filter((registro) =>
      [
        registro.fecha,
        registro.cliente,
        registro.tipoServicio,
        registro.contenedor,
        registro.origen,
        registro.destino,
        registro.conductor,
        registro.camion,
        registro.rotulo,
      ]
        .join(' ')
        .toLowerCase()
        .includes(termino)
    );
  }, [registros, busqueda]);

  const totalViajes = registros.length;

  const totalIngresos = registros.reduce(
    (total, registro) => total + registro.precioViaje,
    0
  );

  const viajesSinAsignar = registros.filter(
    (registro) => !registro.conductor || !registro.camion
  ).length;

  const dinero = (valor: number) =>
    valor.toLocaleString('es-DO', {
      style: 'currency',
      currency: 'DOP',
    });

  const formatoFecha = (valor: string) => {
    if (!valor) return '';

    const [anio, mes, dia] = valor.split('-').map(Number);

    return new Intl.DateTimeFormat('es-DO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(anio, mes - 1, dia));
  };

  return (
    <main className="min-h-screen bg-slate-100 p-5 md:p-8">
      <div className="mx-auto max-w-7xl">
        <button
          onClick={() => router.push('/transporte')}
          className="mb-6 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={18} />
          Volver a Transporte
        </button>

        <div className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-blue-700">
              <CalendarDays size={20} />
              <span className="text-sm font-semibold uppercase tracking-wider">
                Módulo de Transporte
              </span>
            </div>

            <h1 className="text-3xl font-bold text-slate-900">
              Detalle diario de transporte
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Control de las operaciones realizadas con transporte propio.
            </p>
          </div>

          <button
            type="button"
            onClick={sincronizarOperaciones}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
          >
            <RefreshCw size={18} />
            Sincronizar con Logística
          </button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <ClipboardList size={21} />
              </div>
              <p className="text-sm text-slate-500">Viajes registrados</p>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {totalViajes}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Truck size={21} />
              </div>
              <p className="text-sm text-slate-500">Ingresos de los viajes</p>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">
              {dinero(totalIngresos)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Truck size={21} />
              </div>
              <p className="text-sm text-slate-500">Pendientes de asignación</p>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {viajesSinAsignar}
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
                  Operaciones de transporte propio
                </h2>
                <p className="text-sm text-slate-500">
                  Operaciones importadas desde el módulo de Logística.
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
            <table className="w-full min-w-[1500px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-3 py-3 font-semibold">Fecha</th>
                  <th className="px-3 py-3 font-semibold">Cliente</th>
                  <th className="px-3 py-3 font-semibold">Contenedor</th>
                  <th className="px-3 py-3 font-semibold">Origen</th>
                  <th className="px-3 py-3 font-semibold">Destino</th>
                  <th className="px-3 py-3 font-semibold">Conductor</th>
                  <th className="px-3 py-3 font-semibold">Camión</th>
                  <th className="px-3 py-3 font-semibold">Rótulo</th>
                  <th className="px-3 py-3 text-right font-semibold">Precio del viaje</th>
                  <th className="px-3 py-3 text-center font-semibold">Acciones</th>
                </tr>
              </thead>

              <tbody>
                {cargando ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center text-slate-400">
                      Cargando operaciones...
                    </td>
                  </tr>
                ) : registrosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center text-slate-400">
                      No hay operaciones de transporte propio. Utiliza
                      «Sincronizar con Logística» para importar las operaciones.
                    </td>
                  </tr>
                ) : (
                  registrosFiltrados.map((registro) => (
                    <tr
                      key={registro.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-3 py-3">
                        {formatoFecha(registro.fecha)}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-800">
                        {registro.cliente}
                      </td>
                      <td className="px-3 py-3">{registro.contenedor}</td>
                      <td className="px-3 py-3">{registro.origen}</td>
                      <td className="px-3 py-3">{registro.destino}</td>
                      <td className="px-3 py-3">
                        {registro.conductor || (
                          <span className="text-amber-600">Sin asignar</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {registro.camion || (
                          <span className="text-amber-600">Sin asignar</span>
                        )}
                      </td>
                      <td className="px-3 py-3">{registro.rotulo || '—'}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-slate-800">
                        {dinero(registro.precioViaje)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => abrirEdicion(registro)}
                            title="Asignar conductor y camión"
                            className="rounded-lg p-2 text-blue-700 transition hover:bg-blue-50"
                          >
                            <Pencil size={18} />
                          </button>
                          <button
                            type="button"
                            onClick={() => eliminarRegistro(registro.id)}
                            title="Eliminar registro"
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
                    Asignar conductor y camión
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Los datos del viaje y su precio provienen de Logística.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={cancelarFormulario}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                  title="Cerrar"
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={guardarRegistro} className="p-6">
                <div className="mb-6 rounded-xl bg-slate-50 p-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-slate-500">Fecha</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {formatoFecha(fecha)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">Cliente</p>
                      <p className="mt-1 font-semibold text-slate-800">{cliente}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">Servicio</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {tipoServicio}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">Contenedor</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {contenedor}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">Origen</p>
                      <p className="mt-1 font-semibold text-slate-800">{origen}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">Destino</p>
                      <p className="mt-1 font-semibold text-slate-800">{destino}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs font-medium text-slate-500">
                        Precio del viaje
                      </p>
                      <p className="mt-1 text-xl font-bold text-blue-700">
                        {dinero(precioViaje)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Conductor
                    </label>
                    <select
                      value={conductor}
                      onChange={(e) => setConductor(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="">Seleccionar conductor</option>
                      {conductor &&
                        !conductores.some(
                          (item) => item.nombre === conductor
                        ) && (
                          <option value={conductor}>{conductor}</option>
                        )}
                      {conductores.map((item) => (
                        <option key={item.id} value={item.nombre}>
                          {item.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Camión
                    </label>
                    <select
                      value={camion}
                      onChange={(e) => {
                        const seleccionado = camiones.find(
                          (item) => item.placa === e.target.value
                        );

                        setCamion(e.target.value);
                        setRotulo(seleccionado?.rotulo || '');
                      }}
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="">Seleccionar camión</option>
                      {camion &&
                        !camiones.some(
                          (item) => item.placa === camion
                        ) && (
                          <option value={camion}>{camion}</option>
                        )}
                      {camiones.map((item) => (
                        <option key={item.id} value={item.placa}>
                          {item.placa} — {item.marca} {item.modelo}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Rótulo
                    </label>
                    <input
                      type="text"
                      value={rotulo}
                      readOnly
                      placeholder="Se completa al seleccionar el camión"
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none"
                    />
                  </div>
                </div>

                <div className="mt-7 flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                  <button
                    type="button"
                    onClick={cancelarFormulario}
                    className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                  >
                    Guardar asignación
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
