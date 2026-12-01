
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  LayoutDashboard,
  Package,
  Truck,
  Menu,
  X,
  ChevronRight,
  LogOut,
  Lock,
  Mail,
} from 'lucide-react';

const modules = [
  { name: 'Inicio', icon: LayoutDashboard },
  { name: 'LOGÍSTICA', icon: Package },
  { name: 'TRANSPORTE', icon: Truck },
];

export default function Home() {
  const router = useRouter();

  const [sessionChecked, setSessionChecked] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState('');
  const [activeModule, setActiveModule] = useState('Inicio');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function openModule(moduleName: string) {
    setSidebarOpen(false);

    if (moduleName === 'LOGÍSTICA') {
      router.push('/logistica');
      return;
    }

    if (moduleName === 'TRANSPORTE') {
      router.push('/transporte');
    }
  }

  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError(`Error de autenticación: ${loginError.message}`);
        return;
      }

      if (!data.user) {
        setError('Supabase no devolvió un usuario.');
        return;
      }

      const { data: role, error: roleError } =
        await supabase.rpc('obtener_rol_usuario');

      if (roleError) {
        setError(`Error al consultar el rol: ${roleError.message}`);
        await supabase.auth.signOut();
        return;
      }

      if (!role) {
        setError('El usuario no tiene un rol registrado.');
        await supabase.auth.signOut();
        return;
      }

      setUserRole(role);
      setLoggedIn(true);
      setSessionChecked(true);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error inesperado al iniciar sesión.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();

    setLoggedIn(false);
    setSessionChecked(false);
    setUserRole('');
    setEmail('');
    setPassword('');
    setActiveModule('Inicio');
    setSidebarOpen(false);
  }

  if (!sessionChecked && !loggedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <form
          onSubmit={login}
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg"
        >
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white">
              <Lock size={30} />
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              Sistema Victor
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Logística y Transporte
            </p>
          </div>

          <label className="mb-2 block text-sm font-medium text-slate-700">
            Correo electrónico
          </label>

          <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-300 px-4">
            <Mail size={18} className="text-slate-400" />

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu correo"
              className="w-full py-3 outline-none"
            />
          </div>

          <label className="mb-2 block text-sm font-medium text-slate-700">
            Contraseña
          </label>

          <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-300 px-4">
            <Lock size={18} className="text-slate-400" />

            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tu contraseña"
              className="w-full py-3 outline-none"
            />
          </div>

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600 break-words">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Ingresando...' : 'Iniciar sesión'}
          </button>
        </form>
      </main>
    );
  }

  if (!loggedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="text-slate-600">Verificando sesión...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-950 text-white transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0`}
      >
        <div className="flex h-24 items-center justify-between border-b border-slate-800 px-6">
          <div>
            <h1 className="text-lg font-bold tracking-wide">
              SISTEMA
            </h1>

            <p className="text-xs text-slate-400">
              LOGÍSTICA Y TRANSPORTE
            </p>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden"
          >
            <X size={22} />
          </button>
        </div>

        <nav className="flex-1 space-y-2 px-4 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Menú principal
          </p>

          {modules.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.name;

            return (
              <button
                key={item.name}
                onClick={() => {
                  if (item.name === 'Inicio') {
                    setActiveModule('Inicio');
                    setSidebarOpen(false);
                  } else {
                    setActiveModule(item.name);
                    openModule(item.name);
                  }
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
                  active
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon size={20} />
                <span className="text-sm font-medium">
                  {item.name}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="mb-3 px-3 text-xs text-slate-400">
            Rol:{' '}
            {userRole === 'administrador'
              ? 'Administrador'
              : 'Operador'}
          </div>

          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-slate-300 hover:bg-slate-800"
          >
            <LogOut size={20} />
            <span className="text-sm">Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          aria-label="Cerrar menú"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      )}

      <section className="min-h-screen md:pl-64">
        <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-6 md:px-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-slate-100 md:hidden"
            >
              <Menu size={23} />
            </button>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Sistema de Logística y Transporte
              </h2>

              <p className="text-xs text-slate-500">
                Panel de administración
              </p>
            </div>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
            {userRole === 'administrador' ? 'A' : 'O'}
          </div>
        </header>

        <div className="p-6 md:p-10">
          <div className="mb-8">
            <p className="text-sm font-semibold text-blue-600">
              BIENVENIDO
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              {activeModule === 'Inicio'
                ? 'Panel principal'
                : activeModule}
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              {activeModule === 'Inicio'
                ? 'Selecciona un módulo para comenzar a trabajar.'
                : `Área de trabajo del módulo ${activeModule}.`}
            </p>
          </div>

          {activeModule === 'Inicio' ? (
            <div className="grid gap-6 lg:grid-cols-2">
              {modules.slice(1).map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.name}
                    onClick={() => openModule(item.name)}
                    className="rounded-2xl border border-slate-200 bg-white p-7 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <Icon size={28} />
                    </div>

                    <h3 className="text-xl font-bold text-slate-900">
                      {item.name}
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      {item.name === 'LOGÍSTICA'
                        ? 'Gestión de operaciones logísticas.'
                        : 'Entrar al módulo de transporte.'}
                    </p>

                    <div className="mt-7 flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        Módulo del sistema
                      </span>

                      <ChevronRight
                        size={20}
                        className="text-slate-400"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
