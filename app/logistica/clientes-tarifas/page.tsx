
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Users,
  DollarSign,
  Percent,
  Wallet,
  Save,
} from 'lucide-react';

type Tarifa = {
  id: number;
  cliente: string;
  rnc: string;
  tipoServicio: string;
  destino: string;
  precioBruto: number;
  descuento: number;
  montoNeto: number;
  pagoTransportista: number;
  diferencia: number;
};

const CLAVE_TARIFAS = 'sistema-logistica-clientes-tarifas-v1';

const formatoMoneda = (valor: number) =>
  new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP',
    minimumFractionDigits: 2,
  }).format(valor);

const normalizar = (valor: string) =>
  valor.trim().toLocaleLowerCase('es-DO');

const agregarOpcion = (
  opciones: string[],
  valor: string
) => {
  const limpio = valor.trim();

  if (!limpio) return opciones;

  if (opciones.some((item) => normalizar(item) === normalizar(limpio))) {
    return opciones;
  }

  return [...opciones, limpio];
};

export default function ClientesTarifasPage() {
  const router = useRouter();

  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [datosCargados, setDatosCargados] = useState(false);

  useEffect(() => {
    try {
      const guardadas = localStorage.getItem(CLAVE_TARIFAS);

      if (guardadas) {
        setTarifas(JSON.parse(guardadas) as Tarifa[]);
      }
    } catch (error) {
      console.error('No se pudieron cargar las tarifas:', error);
    } finally {
      setDatosCargados(true);
    }
  }, []);

  useEffect(() => {
    if (!datosCargados) return;

    try {
      localStorage.setItem(CLAVE_TARIFAS, JSON.stringify(tarifas));
    } catch (error) {
      console.error('No se pudieron guardar las tarifas:', error);
    }
  }, [tarifas, datosCargados]);

  const [busqueda, setBusqueda] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [cliente, setCliente] = useState('');
  const [rnc, setRnc] = useState('');
  const [tipoServicio, setTipoServicio] = useState('Viaje');
  const [destino, setDestino] = useState('');
  const [precioBruto, setPrecioBruto] = useState('');
  const [pagoTransportista, setPagoTransportista] = useState('');

  const [nuevoCliente, setNuevoCliente] = useState('');
  const [nuevoDestino, setNuevoDestino] = useState('');
  const [nuevoPrecio, setNuevoPrecio] = useState(false);
  const [nuevoPago, setNuevoPago] = useState(false);

  const bruto = Number(precioBruto) || 0;
  const pago = Number(pagoTransportista) || 0;
  const descuento = bruto * 0.1;
  const montoNeto = bruto - descuento;
  const diferencia = montoNeto - pago;

  const clientes = useMemo(() => {
    return Array.from(
      new Map(
        tarifas.map((item) => [normalizar(item.cliente), item.cliente])
      ).values()
    );
  }, [tarifas]);

  const destinos = useMemo(() => {
    return tarifas.reduce<string[]>((lista, item) => {
      return agregarOpcion(lista, item.destino);
    }, []);
  }, [tarifas]);

  const precios = useMemo(() => {
    return Array.from(
      new Set(tarifas.map((item) => item.precioBruto))
    ).sort((a, b) => a - b);
  }, [tarifas]);

  const pagos = useMemo(() => {
    return Array.from(
      new Set(tarifas.map((item) => item.pagoTransportista))
    ).sort((a, b) => a - b);
  }, [tarifas]);

  const seleccionarCliente = (valor: string) => {
    setCliente(valor);

    const existente = tarifas.find(
      (item) => normalizar(item.cliente) === normalizar(valor)
    );

    if (existente) {
      setRnc(existente.rnc);
    } else {
      setRnc('');
    }
  };

  const limpiarFormulario = () => {
    setCliente('');
    setRnc('');
    setTipoServicio('Viaje');
    setDestino('');
    setPrecioBruto('');
    setPagoTransportista('');
    setNuevoCliente('');
    setNuevoDestino('');
    setNuevoPrecio(false);
    setNuevoPago(false);
    setEditandoId(null);
  };

  const abrirRegistro = () => {
    limpiarFormulario();
    setModalAbierto(true);
  };

  const abrirEdicion = (tarifa: Tarifa) => {
    setEditandoId(tarifa.id);
    setCliente(tarifa.cliente);
    setRnc(tarifa.rnc);
    setTipoServicio(tarifa.tipoServicio);
    setDestino(tarifa.destino);
    setPrecioBruto(String(tarifa.precioBruto));
    setPagoTransportista(String(tarifa.pagoTransportista));
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    limpiarFormulario();
  };

  const guardarTarifa = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const clienteExistente = tarifas.find(
      (item) =>
        normalizar(item.cliente) === normalizar(cliente) &&
        item.id !== editandoId
    );

    const registro: Tarifa = {
      id: editandoId ?? Date.now(),
      cliente: clienteExistente?.cliente ?? cliente.trim(),
      rnc: rnc.trim(),
      tipoServicio,
      destino: destino.trim(),
      precioBruto: bruto,
      descuento,
      montoNeto,
      pagoTransportista: pago,
      diferencia,
    };

    if (editandoId !== null) {
      setTarifas((actuales) =>
        actuales.map((item) =>
          item.id === editandoId ? registro : item
        )
      );
    } else {
      setTarifas((actuales) => [registro, ...actuales]);
    }

    cerrarModal();
  };

  const eliminarTarifa = (id: number) => {
    const confirmar = window.confirm(
      '¿Estás seguro de que deseas eliminar este registro?'
    );

    if (!confirmar) return;

    setTarifas((actuales) =>
      actuales.filter((item) => item.id !== id)
    );
  };

  const tarifasFiltradas = useMemo(() => {
    const termino = normalizar(busqueda);

    if (!termino) return tarifas;

    return tarifas.filter((item) =>
      [
        item.cliente,
        item.rnc,
        item.tipoServicio,
        item.destino,
      ].some((dato) => normalizar(String(dato)).includes(termino))
    );
  }, [tarifas, busqueda]);

  const totalClientes = new Set(
    tarifas.map((item) => normalizar(item.cliente))
  ).size;

  const totalBruto = tarifas.reduce(
    (total, item) => total + item.precioBruto, 0
  );

  const totalDescuento = tarifas.reduce(
    (total, item) => total + item.descuento, 0
  );

  const totalDiferencia = tarifas.reduce(
    (total, item) => total + item.diferencia, 0
  );

  const campo = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-700';

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/logistica')}
              className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 transition hover:bg-slate-100"
              title="Volver"
            >
              <ArrowLeft size={20} />
            </button>

            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                Registro de clientes y tarifas
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Administración de clientes, precios y pagos a transportistas
              </p>
            </div>
          </div>

          <button
            onClick={abrirRegistro}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
          >
            <Plus size={19} />
            Registrar cliente y tarifa
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { titulo: 'Clientes registrados', valor: String(totalClientes), icono: <Users size={23} />, color: 'text-blue-800 bg-blue-50' },
            { titulo: 'Precio bruto total', valor: formatoMoneda(totalBruto), icono: <DollarSign size={23} />, color: 'text-emerald-700 bg-emerald-50' },
            { titulo: 'Descuento acumulado (10%)', valor: formatoMoneda(totalDescuento), icono: <Percent size={23} />, color: 'text-amber-700 bg-amber-50' },
            { titulo: 'Diferencia total', valor: formatoMoneda(totalDiferencia), icono: <Wallet size={23} />, color: 'text-violet-700 bg-violet-50' },
          ].map((item) => (
            <div key={item.titulo} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">{item.titulo}</p>
                  <p className="mt-2 text-xl font-bold text-slate-800">{item.valor}</p>
                </div>
                <div className={`rounded-xl p-3 ${item.color}`}>
                  {item.icono}
                </div>
              </div>
            </div>
          ))}
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Clientes y tarifas registradas
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Consulta, modifica o elimina los registros
              </p>
            </div>

            <div className="relative w-full md:max-w-sm">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar cliente, RNC o destino..."
                className={`${campo} pl-10`}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  {['Cliente', 'RNC', 'Servicio', 'Destino', 'Precio bruto', '10%', 'Monto neto', 'Pago transportista', 'Diferencia', 'Acciones'].map((titulo, i) => (
                    <th key={titulo} className={`px-4 py-4 font-semibold ${i >= 4 && i <= 8 ? 'text-right' : ''} ${i === 9 ? 'text-center' : ''}`}>
                      {titulo}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {tarifasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center text-slate-500">
                      {busqueda ? 'No se encontraron registros.' : 'Todavía no hay clientes y tarifas registrados.'}
                    </td>
                  </tr>
                ) : tarifasFiltradas.map((item) => (
                  <tr key={item.id} className="transition hover:bg-slate-50">
                    <td className="px-4 py-4 font-semibold text-slate-800">{item.cliente}</td>
                    <td className="px-4 py-4 text-slate-600">{item.rnc || '—'}</td>
                    <td className="px-4 py-4 text-slate-600">{item.tipoServicio}</td>
                    <td className="px-4 py-4 text-slate-600">{item.destino}</td>
                    <td className="px-4 py-4 text-right">{formatoMoneda(item.precioBruto)}</td>
                    <td className="px-4 py-4 text-right">{formatoMoneda(item.descuento)}</td>
                    <td className="px-4 py-4 text-right">{formatoMoneda(item.montoNeto)}</td>
                    <td className="px-4 py-4 text-right">{formatoMoneda(item.pagoTransportista)}</td>
                    <td className="px-4 py-4 text-right font-semibold">{formatoMoneda(item.diferencia)}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => abrirEdicion(item)} title="Editar" className="rounded-lg border border-blue-200 p-2 text-blue-700 hover:bg-blue-50">
                          <Pencil size={17} />
                        </button>
                        <button onClick={() => eliminarTarifa(item.id)} title="Eliminar" className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50">
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-200 px-5 py-3 text-sm text-slate-500">
            Registros: {tarifasFiltradas.length}
          </div>
        </section>
      </div>

      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {editandoId !== null ? 'Editar cliente y tarifa' : 'Registrar cliente y tarifa'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Selecciona registros existentes o agrega opciones nuevas
                </p>
              </div>

              <button onClick={cerrarModal} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Cerrar">
                <X size={21} />
              </button>
            </div>

            <form onSubmit={guardarTarifa} className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Nombre del cliente</label>
                  <select
                    required
                    value={cliente}
                    onChange={(e) => {
                      if (e.target.value === '__nuevo__') {
                        setNuevoCliente('');
                        return;
                      }
                      seleccionarCliente(e.target.value);
                    }}
                    className={campo}
                  >
                    <option value="">Seleccionar cliente</option>
                    {clientes.map((item) => (
                      <option key={normalizar(item)} value={item}>{item}</option>
                    ))}
                    <option value="__nuevo__">+ Agregar cliente nuevo</option>
                  </select>

                  <input
                    required
                    value={cliente}
                    onChange={(e) => seleccionarCliente(e.target.value)}
                    placeholder="Escribir nombre del cliente nuevo"
                    className={`${campo} mt-2`}
                    list="clientes-disponibles"
                  />
                  <datalist id="clientes-disponibles">
                    {clientes.map((item) => <option key={item} value={item} />)}
                  </datalist>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">RNC</label>
                  <input
                    value={rnc}
                    onChange={(e) => setRnc(e.target.value)}
                    placeholder="RNC del cliente"
                    className={campo}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Tipo de servicio</label>
                  <select value={tipoServicio} onChange={(e) => setTipoServicio(e.target.value)} className={campo}>
                    <option value="Viaje">Viaje</option>
                    <option value="Retorno">Retorno</option>
                    <option value="Movimiento">Movimiento</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Destino</label>
                  <select
                    value={destinos.some((item) => normalizar(item) === normalizar(destino)) ? destino : '__nuevo__'}
                    onChange={(e) => {
                      if (e.target.value === '__nuevo__') {
                        setDestino('');
                      } else {
                        setDestino(e.target.value);
                      }
                    }}
                    className={campo}
                  >
                    <option value="">Seleccionar destino</option>
                    {destinos.map((item) => <option key={normalizar(item)} value={item}>{item}</option>)}
                    <option value="__nuevo__">+ Agregar destino nuevo</option>
                  </select>
                  <input
                    required
                    value={destino}
                    onChange={(e) => setDestino(e.target.value)}
                    placeholder="Escribir destino nuevo"
                    className={`${campo} mt-2`}
                    list="destinos-disponibles"
                  />
                  <datalist id="destinos-disponibles">
                    {destinos.map((item) => <option key={item} value={item} />)}
                  </datalist>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Precio bruto</label>
                  <select
                    value={nuevoPrecio || !precios.includes(bruto) && precioBruto !== '' ? '__nuevo__' : precioBruto}
                    onChange={(e) => {
                      setNuevoPrecio(e.target.value === '__nuevo__');
                      if (e.target.value !== '__nuevo__') setPrecioBruto(e.target.value);
                    }}
                    className={campo}
                  >
                    <option value="">Seleccionar precio</option>
                    {precios.map((item) => <option key={item} value={item}>{formatoMoneda(item)}</option>)}
                    <option value="__nuevo__">+ Introducir precio nuevo</option>
                  </select>
                  {(nuevoPrecio || (precioBruto !== '' && !precios.includes(bruto))) && (
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={precioBruto}
                      onChange={(e) => setPrecioBruto(e.target.value)}
                      placeholder="0.00"
                      className={`${campo} mt-2`}
                    />
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Pago a transportista</label>
                  <select
                    value={nuevoPago || (!pagos.includes(pago) && pagoTransportista !== '') ? '__nuevo__' : pagoTransportista}
                    onChange={(e) => {
                      setNuevoPago(e.target.value === '__nuevo__');
                      if (e.target.value !== '__nuevo__') setPagoTransportista(e.target.value);
                    }}
                    className={campo}
                  >
                    <option value="">Seleccionar pago</option>
                    {pagos.map((item) => <option key={item} value={item}>{formatoMoneda(item)}</option>)}
                    <option value="__nuevo__">+ Introducir pago nuevo</option>
                  </select>
                  {(nuevoPago || (pagoTransportista !== '' && !pagos.includes(pago))) && (
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={pagoTransportista}
                      onChange={(e) => setPagoTransportista(e.target.value)}
                      placeholder="0.00"
                      className={`${campo} mt-2`}
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">Descuento 10%</p>
                  <p className="mt-1 font-bold text-slate-800">{formatoMoneda(descuento)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Monto menos el 10%</p>
                  <p className="mt-1 font-bold text-slate-800">{formatoMoneda(montoNeto)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Diferencia</p>
                  <p className="mt-1 font-bold text-slate-800">{formatoMoneda(diferencia)}</p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
                <button type="button" onClick={cerrarModal} className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50">
                  Cancelar
                </button>
                <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-5 py-3 font-semibold text-white hover:bg-blue-800">
                  <Save size={18} />
                  {editandoId !== null ? 'Guardar cambios' : 'Registrar tarifa'}
                </button>
              </div>
            </form>
          </div>
        </div>
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Users,
  DollarSign,
  Percent,
  Wallet,
  Save,
} from 'lucide-react';

type Tarifa = {
  id: number;
  cliente: string;
  rnc: string;
  tipoServicio: string;
  destino: string;
  precioBruto: number;
  descuento: number;
  montoNeto: number;
  pagoTransportista: number;
  diferencia: number;
};

const CLAVE_TARIFAS = 'sistema-logistica-clientes-tarifas-v1';

const formatoMoneda = (valor: number) =>
  new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP',
    minimumFractionDigits: 2,
  }).format(valor);

const normalizar = (valor: string) =>
  valor.trim().toLocaleLowerCase('es-DO');

const agregarOpcion = (
  opciones: string[],
  valor: string
) => {
  const limpio = valor.trim();

  if (!limpio) return opciones;

  if (opciones.some((item) => normalizar(item) === normalizar(limpio))) {
    return opciones;
  }

  return [...opciones, limpio];
};

export default function ClientesTarifasPage() {
  const router = useRouter();

  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [datosCargados, setDatosCargados] = useState(false);

  useEffect(() => {
    try {
      const guardadas = localStorage.getItem(CLAVE_TARIFAS);

      if (guardadas) {
        setTarifas(JSON.parse(guardadas) as Tarifa[]);
      }
    } catch (error) {
      console.error('No se pudieron cargar las tarifas:', error);
    } finally {
      setDatosCargados(true);
    }
  }, []);

  useEffect(() => {
    if (!datosCargados) return;

    try {
      localStorage.setItem(CLAVE_TARIFAS, JSON.stringify(tarifas));
    } catch (error) {
      console.error('No se pudieron guardar las tarifas:', error);
    }
  }, [tarifas, datosCargados]);

  const [busqueda, setBusqueda] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [cliente, setCliente] = useState('');
  const [rnc, setRnc] = useState('');
  const [tipoServicio, setTipoServicio] = useState('Viaje');
  const [destino, setDestino] = useState('');
  const [precioBruto, setPrecioBruto] = useState('');
  const [pagoTransportista, setPagoTransportista] = useState('');

  const [nuevoCliente, setNuevoCliente] = useState('');
  const [nuevoDestino, setNuevoDestino] = useState('');
  const [nuevoPrecio, setNuevoPrecio] = useState(false);

  const bruto = Number(precioBruto) || 0;
  const pago = Number(pagoTransportista) || 0;
  const descuento = bruto * 0.1;
  const montoNeto = bruto - descuento;
  const diferencia = montoNeto - pago;

  const clientes = useMemo(() => {
    return Array.from(
      new Map(
        tarifas.map((item) => [normalizar(item.cliente), item.cliente])
      ).values()
    );
  }, [tarifas]);

  const destinos = useMemo(() => {
    return tarifas.reduce<string[]>((lista, item) => {
      return agregarOpcion(lista, item.destino);
    }, []);
  }, [tarifas]);

  const precios = useMemo(() => {
    return Array.from(
      new Set(tarifas.map((item) => item.precioBruto))
    ).sort((a, b) => a - b);
  }, [tarifas]);

  const seleccionarCliente = (valor: string) => {
    setCliente(valor);

    const existente = tarifas.find(
      (item) => normalizar(item.cliente) === normalizar(valor)
    );

    if (existente) {
      setRnc(existente.rnc);
    } else {
      setRnc('');
    }
  };

  const limpiarFormulario = () => {
    setCliente('');
    setRnc('');
    setTipoServicio('Viaje');
    setDestino('');
    setPrecioBruto('');
    setPagoTransportista('');
    setNuevoCliente('');
    setNuevoDestino('');
    setNuevoPrecio(false);
    setEditandoId(null);
  };

  const abrirRegistro = () => {
    limpiarFormulario();
    setModalAbierto(true);
  };

  const abrirEdicion = (tarifa: Tarifa) => {
    setEditandoId(tarifa.id);
    setCliente(tarifa.cliente);
    setRnc(tarifa.rnc);
    setTipoServicio(tarifa.tipoServicio);
    setDestino(tarifa.destino);
    setPrecioBruto(String(tarifa.precioBruto));
    setPagoTransportista(String(tarifa.pagoTransportista));
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    limpiarFormulario();
  };

  const guardarTarifa = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const clienteExistente = tarifas.find(
      (item) =>
        normalizar(item.cliente) === normalizar(cliente) &&
        item.id !== editandoId
    );

    const registro: Tarifa = {
      id: editandoId ?? Date.now(),
      cliente: clienteExistente?.cliente ?? cliente.trim(),
      rnc: rnc.trim(),
      tipoServicio,
      destino: destino.trim(),
      precioBruto: bruto,
      descuento,
      montoNeto,
      pagoTransportista: pago,
      diferencia,
    };

    if (editandoId !== null) {
      setTarifas((actuales) =>
        actuales.map((item) =>
          item.id === editandoId ? registro : item
        )
      );
    } else {
      setTarifas((actuales) => [registro, ...actuales]);
    }

    cerrarModal();
  };

  const eliminarTarifa = (id: number) => {
    const confirmar = window.confirm(
      '¿Estás seguro de que deseas eliminar este registro?'
    );

    if (!confirmar) return;

    setTarifas((actuales) =>
      actuales.filter((item) => item.id !== id)
    );
  };

  const tarifasFiltradas = useMemo(() => {
    const termino = normalizar(busqueda);

    if (!termino) return tarifas;

    return tarifas.filter((item) =>
      [
        item.cliente,
        item.rnc,
        item.tipoServicio,
        item.destino,
      ].some((dato) => normalizar(String(dato)).includes(termino))
    );
  }, [tarifas, busqueda]);

  const totalClientes = new Set(
    tarifas.map((item) => normalizar(item.cliente))
  ).size;

  const totalBruto = tarifas.reduce(
    (total, item) => total + item.precioBruto, 0
  );

  const totalDescuento = tarifas.reduce(
    (total, item) => total + item.descuento, 0
  );

  const totalDiferencia = tarifas.reduce(
    (total, item) => total + item.diferencia, 0
  );

  const campo = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-700';

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/logistica')}
              className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 transition hover:bg-slate-100"
              title="Volver"
            >
              <ArrowLeft size={20} />
            </button>

            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                Registro de clientes y tarifas
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Administración de clientes, precios y pagos a transportistas
              </p>
            </div>
          </div>

          <button
            onClick={abrirRegistro}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
          >
            <Plus size={19} />
            Registrar cliente y tarifa
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { titulo: 'Clientes registrados', valor: String(totalClientes), icono: <Users size={23} />, color: 'text-blue-800 bg-blue-50' },
            { titulo: 'Precio bruto total', valor: formatoMoneda(totalBruto), icono: <DollarSign size={23} />, color: 'text-emerald-700 bg-emerald-50' },
            { titulo: 'Descuento acumulado (10%)', valor: formatoMoneda(totalDescuento), icono: <Percent size={23} />, color: 'text-amber-700 bg-amber-50' },
            { titulo: 'Diferencia total', valor: formatoMoneda(totalDiferencia), icono: <Wallet size={23} />, color: 'text-violet-700 bg-violet-50' },
          ].map((item) => (
            <div key={item.titulo} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">{item.titulo}</p>
                  <p className="mt-2 text-xl font-bold text-slate-800">{item.valor}</p>
                </div>
                <div className={`rounded-xl p-3 ${item.color}`}>
                  {item.icono}
                </div>
              </div>
            </div>
          ))}
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Clientes y tarifas registradas
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Consulta, modifica o elimina los registros
              </p>
            </div>

            <div className="relative w-full md:max-w-sm">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar cliente, RNC o destino..."
                className={`${campo} pl-10`}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  {['Cliente', 'RNC', 'Servicio', 'Destino', 'Precio bruto', '10%', 'Monto neto', 'Pago transportista', 'Diferencia', 'Acciones'].map((titulo, i) => (
                    <th key={titulo} className={`px-4 py-4 font-semibold ${i >= 4 && i <= 8 ? 'text-right' : ''} ${i === 9 ? 'text-center' : ''}`}>
                      {titulo}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {tarifasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center text-slate-500">
                      {busqueda ? 'No se encontraron registros.' : 'Todavía no hay clientes y tarifas registrados.'}
                    </td>
                  </tr>
                ) : tarifasFiltradas.map((item) => (
                  <tr key={item.id} className="transition hover:bg-slate-50">
                    <td className="px-4 py-4 font-semibold text-slate-800">{item.cliente}</td>
                    <td className="px-4 py-4 text-slate-600">{item.rnc || '—'}</td>
                    <td className="px-4 py-4 text-slate-600">{item.tipoServicio}</td>
                    <td className="px-4 py-4 text-slate-600">{item.destino}</td>
                    <td className="px-4 py-4 text-right">{formatoMoneda(item.precioBruto)}</td>
                    <td className="px-4 py-4 text-right">{formatoMoneda(item.descuento)}</td>
                    <td className="px-4 py-4 text-right">{formatoMoneda(item.montoNeto)}</td>
                    <td className="px-4 py-4 text-right">{formatoMoneda(item.pagoTransportista)}</td>
                    <td className="px-4 py-4 text-right font-semibold">{formatoMoneda(item.diferencia)}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => abrirEdicion(item)} title="Editar" className="rounded-lg border border-blue-200 p-2 text-blue-700 hover:bg-blue-50">
                          <Pencil size={17} />
                        </button>
                        <button onClick={() => eliminarTarifa(item.id)} title="Eliminar" className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50">
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-200 px-5 py-3 text-sm text-slate-500">
            Registros: {tarifasFiltradas.length}
          </div>
        </section>
      </div>

      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {editandoId !== null ? 'Editar cliente y tarifa' : 'Registrar cliente y tarifa'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Selecciona registros existentes o agrega opciones nuevas
                </p>
              </div>

              <button onClick={cerrarModal} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Cerrar">
                <X size={21} />
              </button>
            </div>

            <form onSubmit={guardarTarifa} className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Nombre del cliente</label>
                  <select
                    required
                    value={cliente}
                    onChange={(e) => {
                      if (e.target.value === '__nuevo__') {
                        setNuevoCliente('');
                        return;
                      }
                      seleccionarCliente(e.target.value);
                    }}
                    className={campo}
                  >
                    <option value="">Seleccionar cliente</option>
                    {clientes.map((item) => (
                      <option key={normalizar(item)} value={item}>{item}</option>
                    ))}
                    <option value="__nuevo__">+ Agregar cliente nuevo</option>
                  </select>

                  <input
                    required
                    value={cliente}
                    onChange={(e) => seleccionarCliente(e.target.value)}
                    placeholder="Escribir nombre del cliente nuevo"
                    className={`${campo} mt-2`}
                    list="clientes-disponibles"
                  />
                  <datalist id="clientes-disponibles">
                    {clientes.map((item) => <option key={item} value={item} />)}
                  </datalist>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">RNC</label>
                  <input
                    value={rnc}
                    onChange={(e) => setRnc(e.target.value)}
                    placeholder="RNC del cliente"
                    className={campo}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Tipo de servicio</label>
                  <select value={tipoServicio} onChange={(e) => setTipoServicio(e.target.value)} className={campo}>
                    <option value="Viaje">Viaje</option>
                    <option value="Retorno">Retorno</option>
                    <option value="Movimiento">Movimiento</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Destino</label>
                  <select
                    value={destinos.some((item) => normalizar(item) === normalizar(destino)) ? destino : '__nuevo__'}
                    onChange={(e) => {
                      if (e.target.value === '__nuevo__') {
                        setDestino('');
                      } else {
                        setDestino(e.target.value);
                      }
                    }}
                    className={campo}
                  >
                    <option value="">Seleccionar destino</option>
                    {destinos.map((item) => <option key={normalizar(item)} value={item}>{item}</option>)}
                    <option value="__nuevo__">+ Agregar destino nuevo</option>
                  </select>
                  <input
                    required
                    value={destino}
                    onChange={(e) => setDestino(e.target.value)}
                    placeholder="Escribir destino nuevo"
                    className={`${campo} mt-2`}
                    list="destinos-disponibles"
                  />
                  <datalist id="destinos-disponibles">
                    {destinos.map((item) => <option key={item} value={item} />)}
                  </datalist>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Precio bruto</label>
                  <select
                    value={nuevoPrecio || !precios.includes(bruto) && precioBruto !== '' ? '__nuevo__' : precioBruto}
                    onChange={(e) => {
                      setNuevoPrecio(e.target.value === '__nuevo__');
                      if (e.target.value !== '__nuevo__') setPrecioBruto(e.target.value);
                    }}
                    className={campo}
                  >
                    <option value="">Seleccionar precio</option>
                    {precios.map((item) => <option key={item} value={item}>{formatoMoneda(item)}</option>)}
                    <option value="__nuevo__">+ Introducir precio nuevo</option>
                  </select>
                  {(nuevoPrecio || (precioBruto !== '' && !precios.includes(bruto))) && (
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={precioBruto}
                      onChange={(e) => setPrecioBruto(e.target.value)}
                      placeholder="0.00"
                      className={`${campo} mt-2`}
                    />
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Pago a transportista</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={pagoTransportista}
                    onChange={(e) => setPagoTransportista(e.target.value)}
                    placeholder="Introducir pago manualmente"
                    className={campo}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">Descuento 10%</p>
                  <p className="mt-1 font-bold text-slate-800">{formatoMoneda(descuento)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Monto menos el 10%</p>
                  <p className="mt-1 font-bold text-slate-800">{formatoMoneda(montoNeto)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Diferencia</p>
                  <p className="mt-1 font-bold text-slate-800">{formatoMoneda(diferencia)}</p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
                <button type="button" onClick={cerrarModal} className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50">
                  Cancelar
                </button>
                <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-5 py-3 font-semibold text-white hover:bg-blue-800">
                  <Save size={18} />
                  {editandoId !== null ? 'Guardar cambios' : 'Registrar tarifa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

      )}
    </main>
  );
}
