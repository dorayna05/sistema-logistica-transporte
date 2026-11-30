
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

  const bruto = Number(precioBruto) || 0;
  const pago = Number(pagoTransportista) || 0;
  const descuento = bruto * 0.1;
  const montoNeto = bruto - descuento;
  const diferencia = montoNeto - pago;

  const limpiarFormulario = () => {
    setCliente('');
    setRnc('');
    setTipoServicio('Viaje');
    setDestino('');
    setPrecioBruto('');
    setPagoTransportista('');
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

    const registro: Tarifa = {
      id: editandoId ?? Date.now(),
      cliente: cliente.trim(),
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

    setTarifas((actuales) => actuales.filter((item) => item.id !== id));
  };

  const tarifasFiltradas = useMemo(() => {
    const termino = busqueda.toLowerCase().trim();

    if (!termino) return tarifas;

    return tarifas.filter((item) =>
      [
        item.cliente,
        item.rnc,
        item.tipoServicio,
        item.destino,
      ].some((dato) => dato.toLowerCase().includes(termino))
    );
  }, [tarifas, busqueda]);

  const totalClientes = new Set(
    tarifas.map((item) => item.cliente.toLowerCase())
  ).size;

  const totalBruto = tarifas.reduce(
    (total, item) => total + item.precioBruto,
    0
  );

  const totalDescuento = tarifas.reduce(
    (total, item) => total + item.descuento,
    0
  );

  const totalDiferencia = tarifas.reduce(
    (total, item) => total + item.diferencia,
    0
  );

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
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Clientes registrados</p>
                <p className="mt-2 text-2xl font-bold text-slate-800">
                  {totalClientes}
                </p>
              </div>
              <div className="rounded-xl bg-blue-50 p-3 text-blue-800">
                <Users size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Precio bruto total</p>
                <p className="mt-2 text-xl font-bold text-slate-800">
                  {formatoMoneda(totalBruto)}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                <DollarSign size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Descuento acumulado (10%)</p>
                <p className="mt-2 text-xl font-bold text-slate-800">
                  {formatoMoneda(totalDescuento)}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                <Percent size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Diferencia total</p>
                <p className="mt-2 text-xl font-bold text-slate-800">
                  {formatoMoneda(totalDiferencia)}
                </p>
              </div>
              <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                <Wallet size={23} />
              </div>
            </div>
          </div>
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
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar cliente, RNC o destino..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-700"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-4 font-semibold">Cliente</th>
                  <th className="px-4 py-4 font-semibold">RNC</th>
                  <th className="px-4 py-4 font-semibold">Servicio</th>
                  <th className="px-4 py-4 font-semibold">Destino</th>
                  <th className="px-4 py-4 text-right font-semibold">Precio bruto</th>
                  <th className="px-4 py-4 text-right font-semibold">10%</th>
                  <th className="px-4 py-4 text-right font-semibold">Monto neto</th>
                  <th className="px-4 py-4 text-right font-semibold">Pago transportista</th>
                  <th className="px-4 py-4 text-right font-semibold">Diferencia</th>
                  <th className="px-4 py-4 text-center font-semibold">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {tarifasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center text-slate-500">
                      {busqueda
                        ? 'No se encontraron registros.'
                        : 'Todavía no hay clientes y tarifas registrados.'}
                    </td>
                  </tr>
                ) : (
                  tarifasFiltradas.map((item) => (
                    <tr key={item.id} className="transition hover:bg-slate-50">
                      <td className="px-4 py-4 font-semibold text-slate-800">
                        {item.cliente}
                      </td>
                      <td className="px-4 py-4 text-slate-600">{item.rnc || '—'}</td>
                      <td className="px-4 py-4 text-slate-600">{item.tipoServicio}</td>
                      <td className="px-4 py-4 text-slate-600">{item.destino}</td>
                      <td className="px-4 py-4 text-right text-slate-700">
                        {formatoMoneda(item.precioBruto)}
                      </td>
                      <td className="px-4 py-4 text-right text-slate-700">
                        {formatoMoneda(item.descuento)}
                      </td>
                      <td className="px-4 py-4 text-right text-slate-700">
                        {formatoMoneda(item.montoNeto)}
                      </td>
                      <td className="px-4 py-4 text-right text-slate-700">
                        {formatoMoneda(item.pagoTransportista)}
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-slate-800">
                        {formatoMoneda(item.diferencia)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => abrirEdicion(item)}
                            title="Editar"
                            className="rounded-lg border border-blue-200 p-2 text-blue-700 transition hover:bg-blue-50"
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            onClick={() => eliminarTarifa(item.id)}
                            title="Eliminar"
                            className="rounded-lg border border-red-200 p-2 text-red-600 transition hover:bg-red-50"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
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
                  {editandoId !== null
                    ? 'Editar cliente y tarifa'
                    : 'Registrar cliente y tarifa'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Completa la información del cliente y su tarifa
                </p>
              </div>

              <button
                onClick={cerrarModal}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                title="Cerrar"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={guardarTarifa} className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Nombre del cliente
                  </label>
                  <input
                    required
                    value={cliente}
                    onChange={(e) => setCliente(e.target.value)}
                    placeholder="Nombre del cliente"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    RNC
                  </label>
                  <input
                    value={rnc}
                    onChange={(e) => setRnc(e.target.value)}
                    placeholder="RNC del cliente"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Tipo de servicio
                  </label>
                  <select
                    value={tipoServicio}
                    onChange={(e) => setTipoServicio(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-700"
                  >
                    <option value="Viaje">Viaje</option>
                    <option value="Retorno">Retorno</option>
                    <option value="Movimiento">Movimiento</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Destino
                  </label>
                  <input
                    required
                    value={destino}
                    onChange={(e) => setDestino(e.target.value)}
                    placeholder="Destino"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Precio bruto
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={precioBruto}
                    onChange={(e) => setPrecioBruto(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Pago a transportista
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={pagoTransportista}
                    onChange={(e) => setPagoTransportista(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">Descuento 10%</p>
                  <p className="mt-1 font-bold text-slate-800">
                    {formatoMoneda(descuento)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Monto menos el 10%</p>
                  <p className="mt-1 font-bold text-slate-800">
                    {formatoMoneda(montoNeto)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Diferencia</p>
                  <p className="mt-1 font-bold text-slate-800">
                    {formatoMoneda(diferencia)}
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={cerrarModal}
                  className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
                >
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
