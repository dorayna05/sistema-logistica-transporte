
"use client";

import { useEffect, useMemo, useState } from "react";

type Pago = {
  id: number;
  fechaLimite: string;
  fechaPago: string;
  monto: string;
  mora: string;
};

type Camion = {
  id: number;
  marca: string;
  modelo: string;
  placa: string;
  rotulo: string;
  color: string;
  camarote: string;
  aseguradora: string;
  vigenciaSeguro: string;
  montoSeguro: string;
  proximoPagoSeguro: string;
  tieneFinanciamiento: string;
  montoCuota: string;
  proximoPagoFinanciamiento: string;
  pagosSeguro: Pago[];
  pagosFinanciamiento: Pago[];
};

const STORAGE_KEY = "sistema-transporte-camiones-v1";

const nuevoPago = (): Pago => ({
  id: 0,
  fechaLimite: "",
  fechaPago: "",
  monto: "",
  mora: "",
});

const nuevoCamion = (): Camion => ({
  id: 0,
  marca: "",
  modelo: "",
  placa: "",
  rotulo: "",
  color: "",
  camarote: "",
  aseguradora: "",
  vigenciaSeguro: "",
  montoSeguro: "",
  proximoPagoSeguro: "",
  tieneFinanciamiento: "No",
  montoCuota: "",
  proximoPagoFinanciamiento: "",
  pagosSeguro: [],
  pagosFinanciamiento: [],
});

function diasDiferencia(limite: string, pago: string) {
  if (!limite || !pago) return null;

  const fechaLimite = new Date(`${limite}T12:00:00`);
  const fechaPago = new Date(`${pago}T12:00:00`);

  return Math.round(
    (fechaPago.getTime() - fechaLimite.getTime()) / 86400000
  );
}

function estadoFecha(fecha: string) {
  if (!fecha) return null;

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const limite = new Date(`${fecha}T00:00:00`);
  const dias = Math.ceil(
    (limite.getTime() - hoy.getTime()) / 86400000
  );

  if (dias < 0) {
    return {
      texto: `Vencido hace ${Math.abs(dias)} día(s)`,
      tipo: "vencido",
    };
  }

  if (dias <= 5) {
    return {
      texto: dias === 0 ? "Vence hoy" : `Vence en ${dias} día(s)`,
      tipo: "alerta",
    };
  }

  return {
    texto: `Vence en ${dias} días`,
    tipo: "normal",
  };
}

function diferenciaTexto(pago: Pago) {
  const dias = diasDiferencia(pago.fechaLimite, pago.fechaPago);

  if (dias === null) return "Pendiente de registrar el pago";
  if (dias < 0) return `Pagado ${Math.abs(dias)} día(s) antes`;
  if (dias === 0) return "Pagado en la fecha límite";

  return `Pagado con ${dias} día(s) de atraso`;
}

export default function CamionesPage() {
  const [camiones, setCamiones] = useState<Camion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const [form, setForm] = useState<Camion>(nuevoCamion());
  const [busqueda, setBusqueda] = useState("");
  const [camionAbierto, setCamionAbierto] = useState<number | null>(null);
  const [tipoPago, setTipoPago] = useState<"seguro" | "financiamiento">("seguro");
  const [pagoForm, setPagoForm] = useState<Pago>(nuevoPago());

  useEffect(() => {
    try {
      const guardados = localStorage.getItem(STORAGE_KEY);

      if (guardados) {
        const datos = JSON.parse(guardados);

        if (Array.isArray(datos)) {
          setCamiones(
            datos.map((c: any) => ({
              ...nuevoCamion(),
              ...c,
              pagosSeguro: Array.isArray(c.pagosSeguro)
                ? c.pagosSeguro
                : [],
              pagosFinanciamiento: Array.isArray(c.pagosFinanciamiento)
                ? c.pagosFinanciamiento
                : [],
            }))
          );
        }
      }
    } catch {
      console.error("No se pudieron cargar los camiones.");
    }

    setCargando(false);
  }, []);

  useEffect(() => {
    if (!cargando) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(camiones));
    }
  }, [camiones, cargando]);

  const actualizarCampo = (campo: keyof Camion, valor: string) => {
    setForm((actual) => ({
      ...actual,
      [campo]: valor,
    }));
  };

  const guardarCamion = () => {
    if (editando !== null) {
      setCamiones((actuales) =>
        actuales.map((c) =>
          c.id === editando ? { ...form, id: editando } : c
        )
      );
    } else {
      setCamiones((actuales) => [
        {
          ...form,
          id: Date.now(),
        },
        ...actuales,
      ]);
    }

    setMostrarFormulario(false);
    setEditando(null);
    setForm(nuevoCamion());
  };

  const editarCamion = (camion: Camion) => {
    setForm({ ...camion });
    setEditando(camion.id);
    setMostrarFormulario(true);
  };

  const eliminarCamion = (id: number) => {
    if (!confirm("¿Deseas eliminar este camión y su historial de pagos?")) {
      return;
    }

    setCamiones((actuales) =>
      actuales.filter((c) => c.id !== id)
    );

    if (camionAbierto === id) {
      setCamionAbierto(null);
    }
  };

  const abrirPago = (
    id: number,
    tipo: "seguro" | "financiamiento"
  ) => {
    setCamionAbierto(id);
    setTipoPago(tipo);
    setPagoForm(nuevoPago());
  };

  const guardarPago = (camionId: number) => {
    const pagoGuardado: Pago = {
      ...pagoForm,
      id: Date.now(),
    };

    setCamiones((actuales) =>
      actuales.map((camion) => {
        if (camion.id !== camionId) return camion;

        if (tipoPago === "seguro") {
          return {
            ...camion,
            pagosSeguro: [
              ...camion.pagosSeguro,
              pagoGuardado,
            ],
          };
        }

        return {
          ...camion,
          pagosFinanciamiento: [
            ...camion.pagosFinanciamiento,
            pagoGuardado,
          ],
        };
      })
    );

    setPagoForm(nuevoPago());
  };

  const eliminarPago = (
    camionId: number,
    pagoId: number,
    tipo: "seguro" | "financiamiento"
  ) => {
    if (!confirm("¿Eliminar este registro de pago?")) return;

    setCamiones((actuales) =>
      actuales.map((camion) => {
        if (camion.id !== camionId) return camion;

        return tipo === "seguro"
          ? {
              ...camion,
              pagosSeguro: camion.pagosSeguro.filter(
                (p) => p.id !== pagoId
              ),
            }
          : {
              ...camion,
              pagosFinanciamiento: camion.pagosFinanciamiento.filter(
                (p) => p.id !== pagoId
              ),
            };
      })
    );
  };

  const alertas = useMemo(() => {
    const resultado: {
      camion: Camion;
      concepto: string;
      fecha: string;
      estado: string;
    }[] = [];

    camiones.forEach((camion) => {
      const seguro = estadoFecha(camion.proximoPagoSeguro);

      if (seguro && seguro.tipo !== "normal") {
        resultado.push({
          camion,
          concepto: "Pago del seguro",
          fecha: camion.proximoPagoSeguro,
          estado: seguro.texto,
        });
      }

      if (camion.tieneFinanciamiento === "Sí") {
        const financiamiento = estadoFecha(
          camion.proximoPagoFinanciamiento
        );

        if (financiamiento && financiamiento.tipo !== "normal") {
          resultado.push({
            camion,
            concepto: "Cuota de financiamiento",
            fecha: camion.proximoPagoFinanciamiento,
            estado: financiamiento.texto,
          });
        }
      }
    });

    return resultado;
  }, [camiones]);

  const filtrados = camiones.filter((c) =>
    `${c.marca} ${c.modelo} ${c.placa} ${c.rotulo}`
      .toLowerCase()
      .includes(busqueda.toLowerCase())
  );

  const campo = (
    etiqueta: string,
    propiedad: keyof Camion,
    tipo = "text",
    placeholder = ""
  ) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-600">
        {etiqueta}
      </span>

      <input
        type={tipo}
        value={String(form[propiedad] ?? "")}
        onChange={(e) =>
          actualizarCampo(propiedad, e.target.value)
        }
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </label>
  );

  const selector = (
    etiqueta: string,
    propiedad: keyof Camion,
    opciones: string[]
  ) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-600">
        {etiqueta}
      </span>

      <select
        value={String(form[propiedad] ?? "")}
        onChange={(e) =>
          actualizarCampo(propiedad, e.target.value)
        }
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      >
        <option value="">Seleccionar</option>

        {opciones.map((opcion) => (
          <option key={opcion} value={opcion}>
            {opcion}
          </option>
        ))}
      </select>
    </label>
  );

  const inputPago = (
    etiqueta: string,
    propiedad: keyof Pago,
    tipo = "text"
  ) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-600">
        {etiqueta}
      </span>

      <input
        type={tipo}
        value={String(pagoForm[propiedad] ?? "")}
        onChange={(e) =>
          setPagoForm((actual) => ({
            ...actual,
            [propiedad]: e.target.value,
          }))
        }
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
      />
    </label>
  );

  if (cargando) {
    return (
      <div className="p-8 text-slate-500">
        Cargando camiones...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">
              TRANSPORTE
            </p>

            <h1 className="mt-1 text-3xl font-bold text-slate-800">
              Camiones
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Registro, seguros y financiamientos de la flota
            </p>
          </div>

          <button
            onClick={() => {
              setForm(nuevoCamion());
              setEditando(null);
              setMostrarFormulario(!mostrarFormulario);
            }}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            {mostrarFormulario
              ? "Cerrar formulario"
              : "+ Registrar camión"}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">
              Total de camiones
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-800">
              {camiones.length}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-white p-5">
            <p className="text-sm text-slate-500">
              Alertas próximas
            </p>

            <p className="mt-2 text-3xl font-bold text-amber-600">
              {alertas.filter((a) => a.estado.includes("Vence")).length}
            </p>
          </div>

          <div className="rounded-2xl border border-red-200 bg-white p-5">
            <p className="text-sm text-slate-500">
              Pagos vencidos
            </p>

            <p className="mt-2 text-3xl font-bold text-red-600">
              {alertas.filter((a) => a.estado.includes("Vencido")).length}
            </p>
          </div>
        </div>

        {alertas.length > 0 && (
          <section className="rounded-2xl border border-amber-200 bg-white p-5">
            <h2 className="mb-3 text-lg font-bold text-slate-800">
              Alertas de vencimientos
            </h2>

            <div className="grid gap-3 md:grid-cols-2">
              {alertas.map((alerta, index) => (
                <div
                  key={`${alerta.camion.id}-${alerta.concepto}-${index}`}
                  className="rounded-xl bg-amber-50 p-4"
                >
                  <p className="font-semibold text-slate-800">
                    {alerta.camion.marca} {alerta.camion.modelo} ·{" "}
                    {alerta.camion.placa}
                  </p>

                  <p className="mt-1 text-sm text-slate-600">
                    {alerta.concepto}
                  </p>

                  <p className="mt-1 text-sm font-semibold text-amber-700">
                    {alerta.estado}
                  </p>

                  <p className="text-xs text-slate-500">
                    Fecha límite: {alerta.fecha}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {mostrarFormulario && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
            <h2 className="mb-6 text-xl font-bold text-slate-800">
              {editando !== null
                ? "Editar camión"
                : "Registrar camión"}
            </h2>

            <div className="space-y-6">
              <div>
                <h3 className="mb-4 border-b border-slate-100 pb-2 font-semibold text-slate-700">
                  Datos del camión
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {campo("Marca", "marca")}
                  {campo("Modelo", "modelo")}
                  {campo("Placa", "placa")}
                  {campo("Rótulo", "rotulo")}
                  {campo("Color", "color")}

                  {selector("Camarote", "camarote", [
                    "Con camarote",
                    "Sin camarote",
                  ])}
                </div>
              </div>

              <div>
                <h3 className="mb-4 border-b border-slate-100 pb-2 font-semibold text-slate-700">
                  Seguro
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {campo("Nombre de la aseguradora", "aseguradora")}
                  {campo("Vigencia del seguro hasta", "vigenciaSeguro", "date")}
                  {campo("Monto mensual del seguro", "montoSeguro", "number")}
                  {campo("Próxima fecha límite de pago", "proximoPagoSeguro", "date")}
                </div>
              </div>

              <div>
                <h3 className="mb-4 border-b border-slate-100 pb-2 font-semibold text-slate-700">
                  Financiamiento
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {selector("¿Tiene financiamiento?", "tieneFinanciamiento", [
                    "Sí",
                    "No",
                  ])}

                  {form.tieneFinanciamiento === "Sí" && (
                    <>
                      {campo("Monto de la cuota", "montoCuota", "number")}
                      {campo(
                        "Próxima fecha límite de pago",
                        "proximoPagoFinanciamiento",
                        "date"
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  onClick={() => {
                    setMostrarFormulario(false);
                    setEditando(null);
                  }}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
                >
                  Cancelar
                </button>

                <button
                  onClick={guardarCamion}
                  className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Guardar camión
                </button>
              </div>
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-lg font-bold text-slate-800">
              Camiones registrados
            </h2>

            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por marca, modelo, placa o rótulo..."
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500 sm:max-w-sm"
            />
          </div>

          <div className="mt-5 space-y-4">
            {filtrados.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">
                No hay camiones registrados.
              </div>
            ) : (
              filtrados.map((camion) => (
                <article
                  key={camion.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">
                        {camion.marca} {camion.modelo}
                      </h3>

                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                        <span>Placa: {camion.placa || "—"}</span>
                        <span>Rótulo: {camion.rotulo || "—"}</span>
                        <span>Color: {camion.color || "—"}</span>
                        <span>
                          {camion.camarote || "Camarote no indicado"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() =>
                          setCamionAbierto(
                            camionAbierto === camion.id
                              ? null
                              : camion.id
                          )
                        }
                        className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        {camionAbierto === camion.id
                          ? "Cerrar pagos"
                          : "Ver pagos"}
                      </button>

                      <button
                        onClick={() => editarCamion(camion)}
                        className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        Editar
                      </button>

                      <button
                        onClick={() => eliminarCamion(camion.id)}
                        className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>

                  {camionAbierto === camion.id && (
                    <div className="mt-5 space-y-6 border-t border-slate-100 pt-5">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="rounded-xl bg-slate-50 p-4">
                          <h4 className="font-semibold text-slate-800">
                            Seguro
                          </h4>

                          <p className="mt-2 text-sm text-slate-600">
                            Aseguradora: {camion.aseguradora || "—"}
                          </p>

                          <p className="text-sm text-slate-600">
                            Vigencia hasta: {camion.vigenciaSeguro || "—"}
                          </p>

                          <p className="text-sm text-slate-600">
                            Monto mensual: {camion.montoSeguro || "—"}
                          </p>

                          <p className="text-sm text-slate-600">
                            Próximo pago: {camion.proximoPagoSeguro || "—"}
                          </p>

                          <button
                            onClick={() => abrirPago(camion.id, "seguro")}
                            className="mt-3 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
                          >
                            + Registrar pago del seguro
                          </button>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                          <h4 className="font-semibold text-slate-800">
                            Financiamiento
                          </h4>

                          <p className="mt-2 text-sm text-slate-600">
                            Tiene financiamiento: {camion.tieneFinanciamiento}
                          </p>

                          {camion.tieneFinanciamiento === "Sí" && (
                            <>
                              <p className="text-sm text-slate-600">
                                Monto de cuota: {camion.montoCuota || "—"}
                              </p>

                              <p className="text-sm text-slate-600">
                                Próximo pago:{" "}
                                {camion.proximoPagoFinanciamiento || "—"}
                              </p>

                              <button
                                onClick={() =>
                                  abrirPago(camion.id, "financiamiento")
                                }
                                className="mt-3 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
                              >
                                + Registrar pago de cuota
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {tipoPago && camionAbierto === camion.id && (
                        <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                          <h4 className="mb-3 font-semibold text-slate-800">
                            Registrar pago:{" "}
                            {tipoPago === "seguro"
                              ? "Seguro"
                              : "Financiamiento"}
                          </h4>

                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {inputPago("Fecha límite de pago", "fechaLimite", "date")}
                            {inputPago("Fecha real de pago", "fechaPago", "date")}
                            {inputPago("Monto pagado", "monto", "number")}
                            {inputPago("Monto de mora", "mora", "number")}
                          </div>

                          <div className="mt-3 flex justify-end">
                            <button
                              onClick={() => guardarPago(camion.id)}
                              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                            >
                              Guardar pago
                            </button>
                          </div>
                        </div>
                      )}

                      <div>
                        <h4 className="mb-3 font-semibold text-slate-800">
                          Historial de pagos del seguro
                        </h4>

                        {camion.pagosSeguro.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            Todavía no hay pagos registrados.
                          </p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[650px] text-left text-sm">
                              <thead className="bg-slate-50 text-slate-500">
                                <tr>
                                  <th className="p-3">Fecha límite</th>
                                  <th className="p-3">Fecha de pago</th>
                                  <th className="p-3">Monto</th>
                                  <th className="p-3">Mora</th>
                                  <th className="p-3">Diferencia</th>
                                  <th className="p-3">Acción</th>
                                </tr>
                              </thead>

                              <tbody>
                                {camion.pagosSeguro.map((pago) => (
                                  <tr
                                    key={pago.id}
                                    className="border-t border-slate-100"
                                  >
                                    <td className="p-3">
                                      {pago.fechaLimite || "—"}
                                    </td>
                                    <td className="p-3">
                                      {pago.fechaPago || "Pendiente"}
                                    </td>
                                    <td className="p-3">
                                      {pago.monto || "—"}
                                    </td>
                                    <td className="p-3">
                                      {pago.mora || "—"}
                                    </td>
                                    <td className="p-3">
                                      {diferenciaTexto(pago)}
                                    </td>
                                    <td className="p-3">
                                      <button
                                        onClick={() =>
                                          eliminarPago(
                                            camion.id,
                                            pago.id,
                                            "seguro"
                                          )
                                        }
                                        className="text-red-600 hover:underline"
                                      >
                                        Eliminar
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      {camion.tieneFinanciamiento === "Sí" && (
                        <div>
                          <h4 className="mb-3 font-semibold text-slate-800">
                            Historial de pagos del financiamiento
                          </h4>

                          {camion.pagosFinanciamiento.length === 0 ? (
                            <p className="text-sm text-slate-500">
                              Todavía no hay pagos registrados.
                            </p>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[650px] text-left text-sm">
                                <thead className="bg-slate-50 text-slate-500">
                                  <tr>
                                    <th className="p-3">Fecha límite</th>
                                    <th className="p-3">Fecha de pago</th>
                                    <th className="p-3">Monto</th>
                                    <th className="p-3">Mora</th>
                                    <th className="p-3">Diferencia</th>
                                    <th className="p-3">Acción</th>
                                  </tr>
                                </thead>

                                <tbody>
                                  {camion.pagosFinanciamiento.map((pago) => (
                                    <tr
                                      key={pago.id}
                                      className="border-t border-slate-100"
                                    >
                                      <td className="p-3">
                                        {pago.fechaLimite || "—"}
                                      </td>
                                      <td className="p-3">
                                        {pago.fechaPago || "Pendiente"}
                                      </td>
                                      <td className="p-3">
                                        {pago.monto || "—"}
                                      </td>
                                      <td className="p-3">
                                        {pago.mora || "—"}
                                      </td>
                                      <td className="p-3">
                                        {diferenciaTexto(pago)}
                                      </td>
                                      <td className="p-3">
                                        <button
                                          onClick={() =>
                                            eliminarPago(
                                              camion.id,
                                              pago.id,
                                              "financiamiento"
                                            )
                                          }
                                          className="text-red-600 hover:underline"
                                        >
                                          Eliminar
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
