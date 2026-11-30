
"use client";

import { useEffect, useMemo, useState } from "react";

type TipoCombustible = "Gasolina" | "Gasoil";
type FormaPago = "Efectivo" | "Crédito";

type RegistroCombustible = {
  id: number;
  fecha: string;
  tipo: TipoCombustible;
  vehiculo: string;
  conductor: string;
  combustibleExistente: string;
  cantidadSuministrada: string;
  precioGalon: string;
  formaPago: FormaPago;
};

const STORAGE_KEY = "sistema-transporte-combustible-v1";

const formatoDinero = (valor: number) =>
  valor.toLocaleString("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
  });

const formatoNumero = (valor: number) =>
  valor.toLocaleString("es-DO", {
    maximumFractionDigits: 2,
  });

const fechaActual = () => {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
};

// La fecha queda vacía durante el prerenderizado.
// Se completa desde el navegador después de montar el componente.
const formularioInicial = (
  fecha: string = ""
): Omit<RegistroCombustible, "id"> => ({
  fecha,
  tipo: "Gasoil",
  vehiculo: "",
  conductor: "",
  combustibleExistente: "",
  cantidadSuministrada: "",
  precioGalon: "",
  formaPago: "Efectivo",
});

export default function CombustiblePage() {
  const [registros, setRegistros] = useState<RegistroCombustible[]>([]);
  const [cargando, setCargando] = useState(true);

  const [formulario, setFormulario] = useState(formularioInicial);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  useEffect(() => {
    setFormulario((actual) => ({
      ...actual,
      fecha: fechaActual(),
    }));

    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      if (guardado) {
        const datos = JSON.parse(guardado);
        if (Array.isArray(datos)) {
          setRegistros(datos);
        }
      }
    } catch (error) {
      console.error("Error al cargar combustible:", error);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!cargando) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(registros));
    }
  }, [registros, cargando]);

  const registrosFiltrados = useMemo(() => {
    return registros
      .filter((registro) => {
        if (desde && registro.fecha < desde) return false;
        if (hasta && registro.fecha > hasta) return false;
        return true;
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [registros, desde, hasta]);

  const calcularTotal = (registro: RegistroCombustible) =>
    (Number(registro.cantidadSuministrada) || 0) *
    (Number(registro.precioGalon) || 0);

  const calcularFinal = (registro: RegistroCombustible) =>
    (Number(registro.combustibleExistente) || 0) +
    (Number(registro.cantidadSuministrada) || 0);

  const resumen = useMemo(() => {
    const gasolina = registrosFiltrados.filter(
      (r) => r.tipo === "Gasolina"
    );

    const gasoil = registrosFiltrados.filter(
      (r) => r.tipo === "Gasoil"
    );

    return {
      galonesGasolina: gasolina.reduce(
        (suma, r) => suma + (Number(r.cantidadSuministrada) || 0),
        0
      ),
      galonesGasoil: gasoil.reduce(
        (suma, r) => suma + (Number(r.cantidadSuministrada) || 0),
        0
      ),
      totalGasolina: gasolina.reduce(
        (suma, r) => suma + calcularTotal(r),
        0
      ),
      totalGasoil: gasoil.reduce(
        (suma, r) => suma + calcularTotal(r),
        0
      ),
      totalGeneral: registrosFiltrados.reduce(
        (suma, r) => suma + calcularTotal(r),
        0
      ),
    };
  }, [registrosFiltrados]);

  const resumenVehiculos = useMemo(() => {
    const agrupados: Record<
      string,
      {
        gasolina: number;
        gasoil: number;
        total: number;
      }
    > = {};

    registrosFiltrados.forEach((registro) => {
      const nombre = registro.vehiculo.trim() || "Sin vehículo";

      if (!agrupados[nombre]) {
        agrupados[nombre] = {
          gasolina: 0,
          gasoil: 0,
          total: 0,
        };
      }

      if (registro.tipo === "Gasolina") {
        agrupados[nombre].gasolina +=
          Number(registro.cantidadSuministrada) || 0;
      } else {
        agrupados[nombre].gasoil +=
          Number(registro.cantidadSuministrada) || 0;
      }

      agrupados[nombre].total += calcularTotal(registro);
    });

    return Object.entries(agrupados).sort((a, b) =>
      a[0].localeCompare(b[0])
    );
  }, [registrosFiltrados]);

  const actualizarCampo = (
    campo: keyof Omit<RegistroCombustible, "id">,
    valor: string
  ) => {
    setFormulario((actual) => ({
      ...actual,
      [campo]: valor,
    }));
  };

  const abrirNuevoRegistro = () => {
    setFormulario(formularioInicial(fechaActual()));
    setEditandoId(null);
    setFormularioAbierto(true);
  };

  const guardarRegistro = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (editandoId !== null) {
      setRegistros((actual) =>
        actual.map((registro) =>
          registro.id === editandoId
            ? { ...formulario, id: editandoId }
            : registro
        )
      );
    } else {
      setRegistros((actual) => [
        ...actual,
        {
          ...formulario,
          id: Date.now(),
        },
      ]);
    }

    setFormulario(formularioInicial(fechaActual()));
    setEditandoId(null);
    setFormularioAbierto(false);
  };

  const editarRegistro = (registro: RegistroCombustible) => {
    setFormulario({
      fecha: registro.fecha,
      tipo: registro.tipo,
      vehiculo: registro.vehiculo,
      conductor: registro.conductor,
      combustibleExistente: registro.combustibleExistente,
      cantidadSuministrada: registro.cantidadSuministrada,
      precioGalon: registro.precioGalon,
      formaPago: registro.formaPago,
    });

    setEditandoId(registro.id);
    setFormularioAbierto(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const eliminarRegistro = (id: number) => {
    if (!window.confirm("¿Deseas eliminar este registro de combustible?")) {
      return;
    }

    setRegistros((actual) =>
      actual.filter((registro) => registro.id !== id)
    );
  };

  const cancelarFormulario = () => {
    setFormulario(formularioInicial(fechaActual()));
    setEditandoId(null);
    setFormularioAbierto(false);
  };

  const limpiarFiltros = () => {
    setDesde("");
    setHasta("");
  };

  if (cargando) {
    return (
      <div className="p-8 text-slate-500">
        Cargando registros de combustible...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Combustible
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Registro y control de combustible suministrado a los vehículos.
            </p>
          </div>

          {!formularioAbierto && (
            <button
              onClick={abrirNuevoRegistro}
              className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              + Registrar combustible
            </button>
          )}
        </div>

        {formularioAbierto && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-800">
                {editandoId !== null
                  ? "Editar registro de combustible"
                  : "Nuevo registro de combustible"}
              </h2>

              <button
                type="button"
                onClick={cancelarFormulario}
                className="text-sm font-medium text-slate-500 hover:text-slate-800"
              >
                Cerrar
              </button>
            </div>

            <form onSubmit={guardarRegistro} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={formulario.fecha}
                    onChange={(e) =>
                      actualizarCampo("fecha", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Tipo de combustible
                  </label>
                  <select
                    value={formulario.tipo}
                    onChange={(e) =>
                      actualizarCampo("tipo", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                  >
                    <option value="Gasolina">Gasolina</option>
                    <option value="Gasoil">Gasoil</option>
                  </select>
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
                    placeholder="Ej. Camión placa..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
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
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Combustible existente (gal)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={formulario.combustibleExistente}
                    onChange={(e) =>
                      actualizarCampo(
                        "combustibleExistente",
                        e.target.value
                      )
                    }
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Cantidad suministrada (gal)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={formulario.cantidadSuministrada}
                    onChange={(e) =>
                      actualizarCampo(
                        "cantidadSuministrada",
                        e.target.value
                      )
                    }
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Precio por galón (RD$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={formulario.precioGalon}
                    onChange={(e) =>
                      actualizarCampo("precioGalon", e.target.value)
                    }
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Forma de pago
                  </label>
                  <select
                    value={formulario.formaPago}
                    onChange={(e) =>
                      actualizarCampo("formaPago", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Crédito">Crédito</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 md:grid-cols-3">
                <div>
                  <p className="text-xs font-medium uppercase text-slate-500">
                    Total de compra
                  </p>
                  <p className="mt-1 text-xl font-bold text-blue-700">
                    {formatoDinero(
                      (Number(formulario.cantidadSuministrada) || 0) *
                        (Number(formulario.precioGalon) || 0)
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    Galones suministrados × precio por galón
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase text-slate-500">
                    Combustible existente
                  </p>
                  <p className="mt-1 text-xl font-bold text-slate-800">
                    {formatoNumero(
                      Number(formulario.combustibleExistente) || 0
                    )}{" "}
                    gal
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase text-slate-500">
                    Combustible final informativo
                  </p>
                  <p className="mt-1 text-xl font-bold text-emerald-700">
                    {formatoNumero(
                      (Number(formulario.combustibleExistente) || 0) +
                        (Number(formulario.cantidadSuministrada) || 0)
                    )}{" "}
                    gal
                  </p>
                  <p className="text-xs text-slate-500">
                    Existente + suministrado
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={cancelarFormulario}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  {editandoId !== null
                    ? "Guardar cambios"
                    : "Guardar registro"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-800">
                Reportes por período
              </h2>
              <p className="text-sm text-slate-500">
                Los indicadores y registros se actualizan según las fechas.
              </p>
            </div>

            <button
              onClick={limpiarFiltros}
              className="text-sm font-medium text-blue-600 hover:text-blue-800"
            >
              Limpiar fechas
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Gasolina suministrada</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {formatoNumero(resumen.galonesGasolina)} gal
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatoDinero(resumen.totalGasolina)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Gasoil suministrado</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {formatoNumero(resumen.galonesGasoil)} gal
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatoDinero(resumen.totalGasoil)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total general comprado</p>
            <p className="mt-2 text-2xl font-bold text-blue-700">
              {formatoDinero(resumen.totalGeneral)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Según el período seleccionado
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Registros encontrados</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {registrosFiltrados.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Compras de combustible
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <h2 className="font-bold text-slate-800">
              Consumo suministrado por vehículo
            </h2>
            <p className="text-sm text-slate-500">
              Resumen de galones y costo de combustible por vehículo.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Vehículo</th>
                  <th className="px-5 py-3">Gasolina (gal)</th>
                  <th className="px-5 py-3">Gasoil (gal)</th>
                  <th className="px-5 py-3">Total comprado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resumenVehiculos.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-8 text-center text-slate-400"
                    >
                      No hay registros para este período.
                    </td>
                  </tr>
                ) : (
                  resumenVehiculos.map(([vehiculo, datos]) => (
                    <tr key={vehiculo}>
                      <td className="px-5 py-3 font-semibold text-slate-800">
                        {vehiculo}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {formatoNumero(datos.gasolina)}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {formatoNumero(datos.gasoil)}
                      </td>
                      <td className="px-5 py-3 font-semibold text-slate-800">
                        {formatoDinero(datos.total)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <h2 className="font-bold text-slate-800">
              Historial de combustible
            </h2>
            <p className="text-sm text-slate-500">
              Todos los registros pueden editarse o eliminarse.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Vehículo</th>
                  <th className="px-4 py-3">Conductor</th>
                  <th className="px-4 py-3">Existente</th>
                  <th className="px-4 py-3">Suministrado</th>
                  <th className="px-4 py-3">Precio/galón</th>
                  <th className="px-4 py-3">Total compra</th>
                  <th className="px-4 py-3">Final</th>
                  <th className="px-4 py-3">Pago</th>
                  <th className="px-4 py-3">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {registrosFiltrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Todavía no hay registros de combustible.
                    </td>
                  </tr>
                ) : (
                  registrosFiltrados.map((registro) => (
                    <tr key={registro.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-600">
                        {registro.fecha}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            registro.tipo === "Gasoil"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {registro.tipo}
                        </span>
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-800">
                        {registro.vehiculo || "—"}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {registro.conductor || "—"}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {formatoNumero(
                          Number(registro.combustibleExistente) || 0
                        )}{" "}
                        gal
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {formatoNumero(
                          Number(registro.cantidadSuministrada) || 0
                        )}{" "}
                        gal
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {formatoDinero(
                          Number(registro.precioGalon) || 0
                        )}
                      </td>

                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {formatoDinero(calcularTotal(registro))}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {formatoNumero(calcularFinal(registro))} gal
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {registro.formaPago}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex gap-3">
                          <button
                            onClick={() => editarRegistro(registro)}
                            className="font-semibold text-blue-600 hover:text-blue-800"
                          >
                            Editar
                          </button>

                          <button
                            onClick={() => eliminarRegistro(registro.id)}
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
