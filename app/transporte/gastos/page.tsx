
"use client";

import { useEffect, useMemo, useState, FormEvent } from "react";

type Categoria = "Dieta" | "Peaje" | "Otros";
type MetodoPago = "Efectivo" | "Transferencia" | "Cheque" | "Crédito";
type EstadoPago = "Pagado" | "Pendiente";

type Gasto = {
  id: number;
  fecha: string;
  categoria: Categoria;
  descripcion: string;
  vehiculo: string;
  conductor: string;
  monto: string;
  metodoPago: MetodoPago;
  estado: EstadoPago;
  observaciones: string;
};

const STORAGE_KEY = "transporte-logista-actual-gastos-v1";

const fechaHoy = () => {
  const fecha = new Date();
  return `${fecha.getFullYear()}-${String(
    fecha.getMonth() + 1
  ).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
};

const dinero = (valor: number) =>
  valor.toLocaleString("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
  });

const formularioInicial = (fecha: string = "") => ({
  fecha,
  categoria: "Otros" as Categoria,
  descripcion: "",
  vehiculo: "",
  conductor: "",
  monto: "",
  metodoPago: "Efectivo" as MetodoPago,
  estado: "Pagado" as EstadoPago,
  observaciones: "",
});

export default function GastosPage() {
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [cargando, setCargando] = useState(true);

  const [formulario, setFormulario] = useState(formularioInicial);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("Todas");

  useEffect(() => {
    setFormulario((actual) => ({
      ...actual,
      fecha: fechaHoy(),
    }));

    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      if (guardado) {
        const datos = JSON.parse(guardado);
        if (Array.isArray(datos)) setGastos(datos);
      }
    } catch (error) {
      console.error("Error cargando gastos:", error);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!cargando) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gastos));
    }
  }, [gastos, cargando]);

  const gastosFiltrados = useMemo(() => {
    return gastos
      .filter((gasto) => {
        if (desde && gasto.fecha < desde) return false;
        if (hasta && gasto.fecha > hasta) return false;

        if (
          filtroCategoria !== "Todas" &&
          gasto.categoria !== filtroCategoria
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [gastos, desde, hasta, filtroCategoria]);

  const totalCategoria = (categoria: Categoria) =>
    gastosFiltrados
      .filter((gasto) => gasto.categoria === categoria)
      .reduce((total, gasto) => total + (Number(gasto.monto) || 0), 0);

  const totalGeneral = gastosFiltrados.reduce(
    (total, gasto) => total + (Number(gasto.monto) || 0),
    0
  );

  const totalPagado = gastosFiltrados
    .filter((gasto) => gasto.estado === "Pagado")
    .reduce((total, gasto) => total + (Number(gasto.monto) || 0), 0);

  const totalPendiente = gastosFiltrados
    .filter((gasto) => gasto.estado === "Pendiente")
    .reduce((total, gasto) => total + (Number(gasto.monto) || 0), 0);

  const actualizarCampo = (campo: string, valor: string) => {
    setFormulario((actual) => ({
      ...actual,
      [campo]: valor,
    }));
  };

  const abrirNuevo = () => {
    setFormulario(formularioInicial(fechaHoy()));
    setEditandoId(null);
    setFormularioAbierto(true);
  };

  const guardarGasto = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (editandoId !== null) {
      setGastos((actuales) =>
        actuales.map((gasto) =>
          gasto.id === editandoId
            ? { ...formulario, id: editandoId }
            : gasto
        )
      );
    } else {
      setGastos((actuales) => [
        ...actuales,
        {
          ...formulario,
          id: Date.now(),
        },
      ]);
    }

    setFormulario(formularioInicial(fechaHoy()));
    setEditandoId(null);
    setFormularioAbierto(false);
  };

  const editarGasto = (gasto: Gasto) => {
    setFormulario({
      fecha: gasto.fecha,
      categoria: gasto.categoria,
      descripcion: gasto.descripcion,
      vehiculo: gasto.vehiculo,
      conductor: gasto.conductor,
      monto: gasto.monto,
      metodoPago: gasto.metodoPago,
      estado: gasto.estado,
      observaciones: gasto.observaciones,
    });

    setEditandoId(gasto.id);
    setFormularioAbierto(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const eliminarGasto = (id: number) => {
    if (!window.confirm("¿Deseas eliminar este gasto?")) return;

    setGastos((actuales) =>
      actuales.filter((gasto) => gasto.id !== id)
    );
  };

  const cancelar = () => {
    setFormulario(formularioInicial(fechaHoy()));
    setEditandoId(null);
    setFormularioAbierto(false);
  };

  const limpiarFiltros = () => {
    setDesde("");
    setHasta("");
    setFiltroCategoria("Todas");
  };

  if (cargando) {
    return <div className="p-8 text-slate-500">Cargando gastos...</div>;
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Gastos
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Control de gastos operativos del transporte.
            </p>
          </div>

          {!formularioAbierto && (
            <button
              onClick={abrirNuevo}
              className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              + Registrar gasto
            </button>
          )}
        </div>

        {formularioAbierto && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-800">
                {editandoId !== null ? "Editar gasto" : "Nuevo gasto"}
              </h2>

              <button
                type="button"
                onClick={cancelar}
                className="text-sm text-slate-500 hover:text-slate-800"
              >
                Cerrar
              </button>
            </div>

            <form onSubmit={guardarGasto} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={formulario.fecha}
                    onChange={(e) => actualizarCampo("fecha", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Categoría del gasto
                  </label>
                  <select
                    value={formulario.categoria}
                    onChange={(e) =>
                      actualizarCampo("categoria", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                  >
                    <option value="Dieta">Dieta</option>
                    <option value="Peaje">Peaje</option>
                    <option value="Otros">Otros gastos</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Monto (RD$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={formulario.monto}
                    onChange={(e) => actualizarCampo("monto", e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Descripción
                  </label>
                  <input
                    type="text"
                    value={formulario.descripcion}
                    onChange={(e) =>
                      actualizarCampo("descripcion", e.target.value)
                    }
                    placeholder="Detalle del gasto"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Vehículo
                  </label>
                  <input
                    type="text"
                    value={formulario.vehiculo}
                    onChange={(e) =>
                      actualizarCampo("vehiculo", e.target.value)
                    }
                    placeholder="Camión, placa o identificación"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Conductor
                  </label>
                  <input
                    type="text"
                    value={formulario.conductor}
                    onChange={(e) =>
                      actualizarCampo("conductor", e.target.value)
                    }
                    placeholder="Nombre del conductor"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Método de pago
                  </label>
                  <select
                    value={formulario.metodoPago}
                    onChange={(e) =>
                      actualizarCampo("metodoPago", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Crédito">Crédito</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Estado
                  </label>
                  <select
                    value={formulario.estado}
                    onChange={(e) =>
                      actualizarCampo("estado", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                  >
                    <option value="Pagado">Pagado</option>
                    <option value="Pendiente">Pendiente</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Observaciones
                  </label>
                  <input
                    type="text"
                    value={formulario.observaciones}
                    onChange={(e) =>
                      actualizarCampo("observaciones", e.target.value)
                    }
                    placeholder="Información adicional"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={cancelar}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  {editandoId !== null ? "Guardar cambios" : "Guardar gasto"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-slate-800">
              Filtros de gastos
            </h2>

            <button
              onClick={limpiarFiltros}
              className="text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              Limpiar filtros
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Desde
              </label>
              <input
                type="date"
                value={desde}
                onChange={(e) => setDesde(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Hasta
              </label>
              <input
                type="date"
                value={hasta}
                onChange={(e) => setHasta(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Categoría
              </label>
              <select
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              >
                <option value="Todas">Todas las categorías</option>
                <option value="Dieta">Dietas</option>
                <option value="Peaje">Peajes</option>
                <option value="Otros">Otros gastos</option>
              </select>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total de gastos</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {dinero(totalGeneral)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Dietas</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {dinero(totalCategoria("Dieta"))}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Peajes</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {dinero(totalCategoria("Peaje"))}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Otros gastos</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {dinero(totalCategoria("Otros"))}
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total pagado</p>
            <p className="mt-2 text-xl font-bold text-emerald-700">
              {dinero(totalPagado)}
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total pendiente</p>
            <p className="mt-2 text-xl font-bold text-amber-700">
              {dinero(totalPendiente)}
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <h2 className="font-bold text-slate-800">
              Historial de gastos
            </h2>
            <p className="text-sm text-slate-500">
              {gastosFiltrados.length} registros encontrados.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3">Vehículo</th>
                  <th className="px-4 py-3">Conductor</th>
                  <th className="px-4 py-3">Monto</th>
                  <th className="px-4 py-3">Método</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {gastosFiltrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      No hay gastos registrados para este período.
                    </td>
                  </tr>
                ) : (
                  gastosFiltrados.map((gasto) => (
                    <tr key={gasto.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-600">
                        {gasto.fecha || "—"}
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-700">
                        {gasto.categoria}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {gasto.descripcion || "—"}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {gasto.vehiculo || "—"}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {gasto.conductor || "—"}
                      </td>

                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {dinero(Number(gasto.monto) || 0)}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {gasto.metodoPago}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            gasto.estado === "Pagado"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {gasto.estado}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex gap-3">
                          <button
                            onClick={() => editarGasto(gasto)}
                            className="font-semibold text-blue-600 hover:text-blue-800"
                          >
                            Editar
                          </button>

                          <button
                            onClick={() => eliminarGasto(gasto.id)}
                            className="font-semibold text-red-600 hover:text-red-800"
                          >
                            Eliminar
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
      </div>
    </main>
  );
}
