
"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type Tarifa = {
  id: number | string;
  cliente: string;
  tipoServicio: string;
  destino: string;
  pagoTransportista: number;
};

type Operacion = {
  id: number | string;
  fecha: string;
  cliente: string;
  tipoServicio: string;
  contenedor: string;
  origen: string;
  destino: string;
  transportista: string;
};

type CombustibleViaje = {
  galones: number;
  precioGalon: number;
};

type CombustibleGuardado = {
  [operacionId: string]: CombustibleViaje | undefined;
};

const KEY_TARIFAS = "sistema-logistica-clientes-tarifas-v1";
const KEY_OPERACIONES = "sistema-logistica-detalle-diario-v1";
const KEY_COMBUSTIBLE = "sistema-logistica-combustible-transportistas-v1";

const normalizar = (valor: string | undefined) =>
  (valor || "").trim().toLowerCase();

const moneda = (valor: number) =>
  new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
  }).format(valor || 0);

const numero = (valor: string | number | undefined) => {
  const resultado = Number(valor);
  return Number.isFinite(resultado) && resultado >= 0 ? resultado : 0;
};

export default function PagosTransportistasPage() {
  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [operaciones, setOperaciones] = useState<Operacion[]>([]);
  const [combustible, setCombustible] = useState<CombustibleGuardado>({});
  const [cargado, setCargado] = useState(false);

  const [transportistaSeleccionado, setTransportistaSeleccionado] =
    useState("");

  useEffect(() => {
    try {
      const tarifasGuardadas = localStorage.getItem(KEY_TARIFAS);
      const operacionesGuardadas = localStorage.getItem(KEY_OPERACIONES);
      const combustibleGuardado = localStorage.getItem(KEY_COMBUSTIBLE);

      if (tarifasGuardadas) {
        const datos = JSON.parse(tarifasGuardadas);
        setTarifas(Array.isArray(datos) ? datos : []);
      }

      if (operacionesGuardadas) {
        const datos = JSON.parse(operacionesGuardadas);
        setOperaciones(Array.isArray(datos) ? datos : []);
      }

      if (combustibleGuardado) {
        const datos = JSON.parse(combustibleGuardado);
        setCombustible(datos && typeof datos === "object" ? datos : {});
      }
    } catch (error) {
      console.error("Error al cargar los datos:", error);
    }

    setCargado(true);
  }, []);

  useEffect(() => {
    if (cargado) {
      localStorage.setItem(KEY_COMBUSTIBLE, JSON.stringify(combustible));
    }
  }, [combustible, cargado]);

  const transportistas = useMemo(() => {
    const lista: string[] = [];

    operaciones.forEach((operacion) => {
      const nombre = operacion.transportista?.trim();

      if (
        nombre &&
        normalizar(nombre) !== "propio" &&
        !lista.some(
          (existente) => normalizar(existente) === normalizar(nombre)
        )
      ) {
        lista.push(nombre);
      }
    });

    return lista.sort((a, b) => a.localeCompare(b, "es"));
  }, [operaciones]);

  const viajes = useMemo(() => {
    if (!transportistaSeleccionado) return [];

    return operaciones
      .filter(
        (operacion) =>
          normalizar(operacion.transportista) ===
          normalizar(transportistaSeleccionado)
      )
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [operaciones, transportistaSeleccionado]);

  function obtenerTarifa(operacion: Operacion) {
    return tarifas.find(
      (item) =>
        normalizar(item.cliente) === normalizar(operacion.cliente) &&
        normalizar(item.tipoServicio) ===
          normalizar(operacion.tipoServicio) &&
        normalizar(item.destino) === normalizar(operacion.destino)
    );
  }

  function obtenerPagoViaje(operacion: Operacion) {
    const tarifa = obtenerTarifa(operacion);
    return tarifa ? numero(tarifa.pagoTransportista) : 0;
  }

  function obtenerCombustible(operacionId: string) {
    return combustible[operacionId] || {
      galones: 0,
      precioGalon: 0,
    };
  }

  function actualizarCombustible(
    operacionId: string,
    campo: keyof CombustibleViaje,
    valor: number
  ) {
    setCombustible((actual) => ({
      ...actual,
      [operacionId]: {
        ...actual[operacionId],
        galones: actual[operacionId]?.galones || 0,
        precioGalon: actual[operacionId]?.precioGalon || 0,
        [campo]: valor,
      },
    }));
  }

  const resumen = useMemo(() => {
    return viajes.reduce(
      (total, operacion) => {
        const pago = obtenerPagoViaje(operacion);
        const datosCombustible = combustible[String(operacion.id)] || {
          galones: 0,
          precioGalon: 0,
        };

        const descuento =
          numero(datosCombustible.galones) *
          numero(datosCombustible.precioGalon);

        total.bruto += pago;
        total.galones += numero(datosCombustible.galones);
        total.descuento += descuento;
        total.aPagar += pago - descuento;

        return total;
      },
      {
        bruto: 0,
        galones: 0,
        descuento: 0,
        aPagar: 0,
      }
    );
  }, [viajes, tarifas, combustible]);

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <Link
            href="/logistica"
            className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft size={16} />
            Volver a Logística
          </Link>

          <h1 className="text-2xl font-bold text-slate-900">
            Pago por transportista
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Consulta de viajes, combustible y total a pagar por transportista.
          </p>
        </div>

        {!transportistaSeleccionado ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-slate-900">
                Transportistas con viajes
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Selecciona un transportista para consultar sus viajes.
              </p>
            </div>

            <select
              value={transportistaSeleccionado}
              onChange={(e) => setTransportistaSeleccionado(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-slate-400"
            >
              <option value="">Seleccionar transportista...</option>
              {transportistas.map((nombre) => (
                <option key={normalizar(nombre)} value={nombre}>
                  {nombre}
                </option>
              ))}
            </select>

            {transportistas.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">
                No hay transportistas con viajes registrados.
              </p>
            )}
          </section>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <button
                  onClick={() => setTransportistaSeleccionado("")}
                  className="mb-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                  ← Volver a transportistas
                </button>
                <h2 className="text-xl font-bold text-slate-900">
                  {transportistaSeleccionado}
                </h2>
                <p className="text-sm text-slate-500">
                  {viajes.length}{" "}
                  {viajes.length === 1
                    ? "viaje registrado"
                    : "viajes registrados"}
                </p>
              </div>
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-5">
                <h3 className="text-lg font-semibold text-slate-900">
                  Detalle de viajes
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  El pago bruto se obtiene de Clientes y tarifas. El combustible
                  se descuenta automáticamente para calcular el total a pagar.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[1150px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="px-3 py-3 font-medium">Fecha</th>
                      <th className="px-3 py-3 font-medium">Cliente</th>
                      <th className="px-3 py-3 font-medium">Contenedor</th>
                      <th className="px-3 py-3 font-medium">Pago bruto</th>
                      <th className="px-3 py-3 font-medium">Galones</th>
                      <th className="px-3 py-3 font-medium">Precio x galón</th>
                      <th className="px-3 py-3 font-medium">Descuento combustible</th>
                      <th className="px-3 py-3 font-medium">Pago neto</th>
                    </tr>
                  </thead>

                  <tbody>
                    {viajes.map((operacion) => {
                      const tarifa = obtenerTarifa(operacion);
                      const pago = obtenerPagoViaje(operacion);
                      const datos = obtenerCombustible(String(operacion.id));
                      const descuento = datos.galones * datos.precioGalon;
                      const total = pago - descuento;

                      return (
                        <tr
                          key={String(operacion.id)}
                          className="border-b border-slate-100 last:border-0"
                        >
                          <td className="whitespace-nowrap px-3 py-4">
                            {operacion.fecha}
                          </td>
                          <td className="px-3 py-4 font-medium text-slate-800">
                            {operacion.cliente}
                          </td>
                          <td className="px-3 py-4">
                            {operacion.contenedor}
                          </td>
                          <td className="whitespace-nowrap px-3 py-4 font-semibold">
                            {tarifa ? (
                              moneda(pago)
                            ) : (
                              <span className="text-amber-600">
                                Sin tarifa coincidente
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-4">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={datos.galones || ""}
                              onChange={(e) =>
                                actualizarCombustible(
                                  String(operacion.id),
                                  "galones",
                                  numero(e.target.value)
                                )
                              }
                              placeholder="0"
                              className="w-24 rounded-lg border border-slate-200 px-2 py-2 outline-none focus:border-slate-400"
                            />
                          </td>
                          <td className="px-3 py-4">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={datos.precioGalon || ""}
                              onChange={(e) =>
                                actualizarCombustible(
                                  String(operacion.id),
                                  "precioGalon",
                                  numero(e.target.value)
                                )
                              }
                              placeholder="0.00"
                              className="w-28 rounded-lg border border-slate-200 px-2 py-2 outline-none focus:border-slate-400"
                            />
                          </td>
                          <td className="whitespace-nowrap px-3 py-4 font-medium text-red-600">
                            {moneda(descuento)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-4 font-bold text-slate-900">
                            {moneda(total)}
                          </td>
                        </tr>
                      );
                    })}

                    {viajes.length === 0 && (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-3 py-12 text-center text-slate-400"
                        >
                          Este transportista no tiene viajes registrados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <p className="mt-4 text-xs text-slate-400">
                Los galones y precios se guardan automáticamente en este
                navegador y quedan asociados a cada viaje.
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="mb-5 text-lg font-semibold text-slate-900">
                Resumen total de {transportistaSeleccionado}
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Pago bruto</p>
                  <p className="mt-2 text-xl font-bold text-slate-900">
                    {moneda(resumen.bruto)}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Total de galones</p>
                  <p className="mt-2 text-xl font-bold text-slate-900">
                    {resumen.galones.toLocaleString("es-DO", {
                      maximumFractionDigits: 2,
                    })}{" "}
                    gls
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Descuento combustible</p>
                  <p className="mt-2 text-xl font-bold text-red-600">
                    {moneda(resumen.descuento)}
                  </p>
                </div>

                <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                  <p className="text-sm text-green-700">Pago neto</p>
                  <p className="mt-2 text-2xl font-bold text-green-800">
                    {moneda(resumen.aPagar)}
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
