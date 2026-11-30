
"use client";

import { useEffect, useMemo, useState } from "react";

type TipoSalario = "Fijo" | "Cavala";

type Empleado = {
  id: number;
  nombre: string;
  cedula: string;
  tipoSalario: TipoSalario;
  salario?: string;
};

type Pago = {
  id: number;
  empleadoId: number;
  tipo: TipoSalario;
  fechaDesde: string;
  fechaHasta: string;
  fechaPago: string;
  monto: string;
  observacion: string;
};

type Viaje = {
  id?: number;
  fecha?: string;
  conductor?: string;
  pagoConductor?: number | string;
  [key: string]: unknown;
};

const EMPLEADOS_KEY = "sistema-transporte-nomina-empleados-v1";
const PAGOS_KEY = "sistema-transporte-nomina-pagos-v1";
const VIAJES_KEY = "sistema-transporte-detalle-diario-v1";

const dinero = (valor: number) =>
  new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    maximumFractionDigits: 2,
  }).format(valor);

const fechaHoy = () => {
  const fecha = new Date();
  const local = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

export default function NominaPage() {
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [pagos, setPagos] = useState<Pago[]>([]);
  const [viajes, setViajes] = useState<Viaje[]>([]);
  const [cargando, setCargando] = useState(true);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const [nombre, setNombre] = useState("");
  const [cedula, setCedula] = useState("");
  const [tipoSalario, setTipoSalario] = useState<TipoSalario>("Fijo");
  const [salario, setSalario] = useState("");

  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const [empleadoPago, setEmpleadoPago] = useState<number | null>(null);
  const [pagoEditando, setPagoEditando] = useState<number | null>(null);
  const [montoPago, setMontoPago] = useState("");
  const [fechaPago, setFechaPago] = useState("");
  const [observacion, setObservacion] = useState("");
  const [pagoDesde, setPagoDesde] = useState("");
  const [pagoHasta, setPagoHasta] = useState("");

  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    const hoy = fechaHoy();
    setFechaDesde(hoy.slice(0, 8) + "01");
    setFechaHasta(hoy);
    setFechaPago(hoy);

    try {
      const empleadosGuardados = localStorage.getItem(EMPLEADOS_KEY);
      const pagosGuardados = localStorage.getItem(PAGOS_KEY);
      const viajesGuardados = localStorage.getItem(VIAJES_KEY);

      if (empleadosGuardados) {
        const datos = JSON.parse(empleadosGuardados);
        if (Array.isArray(datos)) setEmpleados(datos);
      }

      if (pagosGuardados) {
        const datos = JSON.parse(pagosGuardados);
        if (Array.isArray(datos)) setPagos(datos);
      }

      if (viajesGuardados) {
        const datos = JSON.parse(viajesGuardados);
        if (Array.isArray(datos)) setViajes(datos);
      }
    } catch {
      console.error("No se pudieron cargar los datos de nómina.");
    }

    setCargando(false);
  }, []);

  useEffect(() => {
    if (!cargando) {
      localStorage.setItem(EMPLEADOS_KEY, JSON.stringify(empleados));
    }
  }, [empleados, cargando]);

  useEffect(() => {
    if (!cargando) {
      localStorage.setItem(PAGOS_KEY, JSON.stringify(pagos));
    }
  }, [pagos, cargando]);

  const limpiarFormulario = () => {
    setNombre("");
    setCedula("");
    setTipoSalario("Fijo");
    setSalario("");
    setEditando(null);
    setMostrarFormulario(false);
  };

  const guardarEmpleado = () => {
    const registro: Empleado = {
      id: editando ?? Date.now(),
      nombre,
      cedula,
      tipoSalario,
      salario,
    };

    if (editando !== null) {
      setEmpleados((actuales) =>
        actuales.map((e) => (e.id === editando ? registro : e))
      );
    } else {
      setEmpleados((actuales) => [...actuales, registro]);
    }

    limpiarFormulario();
  };

  const editarEmpleado = (empleado: Empleado) => {
    setNombre(empleado.nombre);
    setCedula(empleado.cedula);
    setTipoSalario(empleado.tipoSalario);
    setSalario(empleado.salario ?? "");
    setEditando(empleado.id);
    setMostrarFormulario(true);
  };

  const eliminarEmpleado = (id: number) => {
    if (!confirm("¿Deseas eliminar este empleado y sus registros de nómina?")) return;

    setEmpleados((actuales) => actuales.filter((e) => e.id !== id));
    setPagos((actuales) => actuales.filter((p) => p.empleadoId !== id));

    if (empleadoPago === id) cerrarPago();
  };

  // Los conductores se obtienen automáticamente de los viajes registrados.
  const conductores = useMemo(() => {
    const nombres = new Map<string, string>();

    viajes.forEach((viaje) => {
      const nombreConductor =
        typeof viaje.conductor === "string" ? viaje.conductor.trim() : "";

      if (nombreConductor) {
        nombres.set(nombreConductor.toLowerCase(), nombreConductor);
      }
    });

    return Array.from(nombres.values()).sort((a, b) => a.localeCompare(b));
  }, [viajes]);

  const viajesPorConductor = useMemo(() => {
    return conductores.map((conductor) => {
      const registros = viajes.filter((viaje) => {
        const nombreViaje =
          typeof viaje.conductor === "string" ? viaje.conductor.trim() : "";

        return (
          nombreViaje.toLowerCase() === conductor.toLowerCase() &&
          Boolean(viaje.fecha) &&
          String(viaje.fecha) >= fechaDesde &&
          String(viaje.fecha) <= fechaHasta
        );
      });

      const total = registros.reduce((suma, viaje) => {
        const monto = Number(viaje.pagoConductor ?? 0);
        return suma + (Number.isFinite(monto) ? monto : 0);
      }, 0);

      return {
        conductor,
        cantidad: registros.length,
        total,
      };
    });
  }, [conductores, viajes, fechaDesde, fechaHasta]);

  const empleadosFiltrados = empleados.filter((empleado) =>
    `${empleado.nombre} ${empleado.cedula}`
      .toLowerCase()
      .includes(busqueda.toLowerCase())
  );

  const empleadosFijos = empleadosFiltrados.filter(
    (empleado) => empleado.tipoSalario === "Fijo"
  );

  const empleadosCavala = empleadosFiltrados.filter(
    (empleado) => empleado.tipoSalario === "Cavala"
  );

  const abrirPago = (empleado: Empleado, pago?: Pago) => {
    setEmpleadoPago(empleado.id);
    setPagoEditando(pago?.id ?? null);
    setMontoPago(pago?.monto ?? empleado.salario ?? "");
    setFechaPago(pago?.fechaPago ?? fechaHoy());
    setObservacion(pago?.observacion ?? "");
    setPagoDesde(pago?.fechaDesde ?? "");
    setPagoHasta(pago?.fechaHasta ?? "");
  };

  const guardarPago = () => {
    if (empleadoPago === null) return;

    const empleado = empleados.find((e) => e.id === empleadoPago);
    if (!empleado) return;

    const registro: Pago = {
      id: pagoEditando ?? Date.now(),
      empleadoId: empleado.id,
      tipo: empleado.tipoSalario,
      fechaDesde: pagoDesde,
      fechaHasta: pagoHasta,
      fechaPago,
      monto: montoPago,
      observacion,
    };

    if (pagoEditando !== null) {
      setPagos((actuales) =>
        actuales.map((p) => (p.id === pagoEditando ? registro : p))
      );
    } else {
      setPagos((actuales) => [registro, ...actuales]);
    }

    cerrarPago();
  };

  const cerrarPago = () => {
    setEmpleadoPago(null);
    setPagoEditando(null);
    setMontoPago("");
    setFechaPago(fechaHoy());
    setObservacion("");
    setPagoDesde("");
    setPagoHasta("");
  };

  const eliminarPago = (id: number) => {
    if (!confirm("¿Eliminar este registro de pago?")) return;
    setPagos((actuales) => actuales.filter((p) => p.id !== id));
  };

  const totalViajes = viajesPorConductor.reduce(
    (suma, v) => suma + v.total,
    0
  );

  const totalPagosRegistrados = pagos.reduce(
    (suma, pago) => suma + (Number(pago.monto) || 0),
    0
  );

  // Presentación individual de cada empleado y su historial.
  const renderEmpleado = (empleado: Empleado) => {
    const historial = pagos.filter(
      (p) => p.empleadoId === empleado.id
    );

    return (
      <article
        key={empleado.id}
        className="rounded-xl border border-slate-200 p-4"
      >
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h3 className="font-bold text-slate-800">
              {empleado.nombre || "Sin nombre"}
            </h3>

            <p className="text-sm text-slate-500">
              Cédula: {empleado.cedula || "—"}
            </p>

            <p className="mt-2 text-sm font-semibold text-slate-700">
              {empleado.tipoSalario === "Fijo"
                ? "Salario quincenal: "
                : "Pago semanal acordado: "}
              {empleado.salario
                ? dinero(Number(empleado.salario) || 0)
                : "Sin monto registrado"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => abrirPago(empleado)}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
            >
              + Registrar pago
            </button>

            <button
              onClick={() => editarEmpleado(empleado)}
              className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700"
            >
              Editar
            </button>

            <button
              onClick={() => eliminarEmpleado(empleado.id)}
              className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700"
            >
              Eliminar
            </button>
          </div>
        </div>

        {empleadoPago === empleado.id && (
          <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
            <h4 className="mb-3 font-semibold text-slate-800">
              {pagoEditando !== null ? "Editar pago" : "Registrar pago"} ·{" "}
              {empleado.tipoSalario}
            </h4>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label>
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Período desde
                </span>
                <input
                  type="date"
                  value={pagoDesde}
                  onChange={(e) => setPagoDesde(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </label>

              <label>
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Período hasta
                </span>
                <input
                  type="date"
                  value={pagoHasta}
                  onChange={(e) => setPagoHasta(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </label>

              <label>
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Fecha de pago
                </span>
                <input
                  type="date"
                  value={fechaPago}
                  onChange={(e) => setFechaPago(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </label>

              <label>
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Monto pagado (RD$)
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={montoPago}
                  onChange={(e) => setMontoPago(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </label>
            </div>

            <label className="mt-3 block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Observación
              </span>
              <input
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                placeholder="Detalle del pago (opcional)"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>

            <div className="mt-3 flex justify-end gap-2">
              <button
                onClick={cerrarPago}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
              >
                Cancelar
              </button>

              <button
                onClick={guardarPago}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Guardar pago
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 border-t border-slate-100 pt-3">
          <h4 className="mb-2 text-sm font-semibold text-slate-700">
            Historial de pagos
          </h4>

          {historial.length === 0 ? (
            <p className="text-sm text-slate-500">
              Todavía no hay pagos registrados.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-3">Período</th>
                    <th className="p-3">Fecha de pago</th>
                    <th className="p-3">Monto</th>
                    <th className="p-3">Observación</th>
                    <th className="p-3">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {historial.map((pago) => (
                    <tr key={pago.id} className="border-t border-slate-100">
                      <td className="p-3">
                        {pago.fechaDesde || "—"} al {pago.fechaHasta || "—"}
                      </td>
                      <td className="p-3">{pago.fechaPago || "—"}</td>
                      <td className="p-3 font-semibold">
                        {dinero(Number(pago.monto) || 0)}
                      </td>
                      <td className="p-3">{pago.observacion || "—"}</td>
                      <td className="p-3">
                        <div className="flex gap-3">
                          <button
                            onClick={() => abrirPago(empleado, pago)}
                            className="font-medium text-blue-600 hover:underline"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => eliminarPago(pago.id)}
                            className="font-medium text-red-600 hover:underline"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </article>
    );
  };

  if (cargando) {
    return <div className="p-8 text-slate-500">Cargando nómina...</div>;
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">TRANSPORTE</p>
            <h1 className="mt-1 text-3xl font-bold text-slate-800">Nómina</h1>
            <p className="mt-1 text-sm text-slate-500">
              Control de pagos de conductores y colaboradores
            </p>
          </div>

          <button
            onClick={() => {
              limpiarFormulario();
              setMostrarFormulario(true);
            }}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            + Registrar empleado
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Conductores con viajes</p>
            <p className="mt-2 text-3xl font-bold text-slate-800">
              {conductores.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Empleados registrados</p>
            <p className="mt-2 text-3xl font-bold text-slate-800">
              {empleados.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">
              Pagos fijos y Cavala registrados
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {dinero(totalPagosRegistrados)}
            </p>
          </div>
        </div>

        {mostrarFormulario && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7">
            <h2 className="mb-5 text-xl font-bold text-slate-800">
              {editando !== null ? "Editar empleado" : "Registrar empleado"}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label>
                <span className="mb-1.5 block text-sm font-medium text-slate-600">
                  Nombre
                </span>
                <input
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </label>

              <label>
                <span className="mb-1.5 block text-sm font-medium text-slate-600">
                  Cédula
                </span>
                <input
                  value={cedula}
                  onChange={(e) => setCedula(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </label>

              <label>
                <span className="mb-1.5 block text-sm font-medium text-slate-600">
                  Tipo de salario
                </span>
                <select
                  value={tipoSalario}
                  onChange={(e) => setTipoSalario(e.target.value as TipoSalario)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                  <option value="Fijo">Fijo - Quincenal</option>
                  <option value="Cavala">Cavala - Semanal</option>
                </select>
              </label>

              <label>
                <span className="mb-1.5 block text-sm font-medium text-slate-600">
                  {tipoSalario === "Fijo"
                    ? "Salario quincenal (RD$)"
                    : "Pago semanal acordado (RD$)"}
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={salario}
                  onChange={(e) => setSalario(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={limpiarFormulario}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
              >
                Cancelar
              </button>
              <button
                onClick={guardarEmpleado}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Guardar empleado
              </button>
            </div>
          </section>
        )}

        {/* CONDUCTORES */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Conductores por viaje
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Se muestran automáticamente según los viajes asignados en Detalle diario de transporte.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label>
                <span className="mb-1 block text-xs font-medium text-slate-500">
                  Desde
                </span>
                <input
                  type="date"
                  value={fechaDesde}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </label>

              <label>
                <span className="mb-1 block text-xs font-medium text-slate-500">
                  Hasta
                </span>
                <input
                  type="date"
                  value={fechaHasta}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </label>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="rounded-l-lg p-3">Conductor</th>
                  <th className="p-3">Cantidad de viajes</th>
                  <th className="rounded-r-lg p-3">Total a pagar</th>
                </tr>
              </thead>

              <tbody>
                {viajesPorConductor.map((registro) => (
                  <tr
                    key={registro.conductor}
                    className="border-b border-slate-100"
                  >
                    <td className="p-3 font-medium text-slate-800">
                      {registro.conductor}
                    </td>
                    <td className="p-3 text-slate-600">
                      {registro.cantidad}
                    </td>
                    <td className="p-3 font-semibold text-slate-800">
                      {dinero(registro.total)}
                    </td>
                  </tr>
                ))}

                {viajesPorConductor.length === 0 && (
                  <tr>
                    <td colSpan={3} className="p-6 text-center text-slate-500">
                      No hay conductores registrados en los viajes de este período.
                    </td>
                  </tr>
                )}
              </tbody>

              <tfoot>
                <tr className="bg-slate-50 font-bold">
                  <td className="p-3" colSpan={2}>
                    Total de pagos por viaje
                  </td>
                  <td className="p-3">{dinero(totalViajes)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* EMPLEADOS FIJOS */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Empleados fijos
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Salario quincenal e historial independiente de pagos.
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
              {empleadosFijos.length} empleados
            </span>
          </div>

          <div className="mt-4">
            {empleadosFijos.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                No hay empleados fijos registrados.
              </p>
            ) : (
              <div className="space-y-4">
                {empleadosFijos.map(renderEmpleado)}
              </div>
            )}
          </div>
        </section>

        {/* CAVALA */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Cavala
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Pago semanal e historial independiente de liquidaciones.
              </p>
            </div>

            <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-700">
              {empleadosCavala.length} colaboradores
            </span>
          </div>

          <div className="mt-4">
            {empleadosCavala.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                No hay colaboradores Cavala registrados.
              </p>
            ) : (
              <div className="space-y-4">
                {empleadosCavala.map(renderEmpleado)}
              </div>
            )}
          </div>
        </section>

        {/* BÚSQUEDA */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Buscar empleados fijos o Cavala
            </span>
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Escribe el nombre o la cédula..."
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm sm:max-w-md"
            />
          </label>
        </section>

      </div>
    </main>
  );
}
