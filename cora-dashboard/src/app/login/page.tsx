"use client";

import { FormEvent, useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useRouter } from "next/navigation";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (!auth) {
        setError("Configura .env.local con Firebase (ver CONEXION_FIREBASE.md).");
        return;
      }
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (isFirebaseConfigured() && db && cred.user) {
        await setDoc(
          doc(db, "operarios", cred.user.uid),
          {
            nombre: cred.user.displayName || email.split("@")[0],
            email: cred.user.email || email.trim(),
            rol: "operario",
          },
          { merge: true }
        );
      }
      router.push("/dashboard");
    } catch (err) {
      setError("No se pudo iniciar sesión.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-cora-background px-6 py-8 text-white">
      <div className="mx-auto flex w-full max-w-md flex-col">
        <div className="flex flex-col items-center pt-4">
          <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-cora-primary/95">
            <span className="text-4xl">⏱</span>
          </div>
          <h1 className="mt-5 text-6xl font-extrabold tracking-tight text-cora-primary">CORA</h1>
          <p className="mt-2 text-2xl text-slate-300">Control Operativo Real-time</p>
        </div>

        <div className="cora-card mt-8 p-6 text-[#0f2424]">
          <h2 className="text-3xl font-bold text-[#0f2424] sm:text-4xl">Iniciar sesión</h2>
          <p className="mt-1 text-base text-[#5c6f73] sm:text-lg">Bienvenido al turno</p>
          <form className="mt-5 space-y-4" onSubmit={onSubmit}>
            <label className="block text-sm font-semibold text-[#5c6f73]">Correo</label>
            <input
              className="w-full rounded-2xl border border-[#b8caca] bg-white p-4 text-base text-[#0f2424] placeholder:text-[#8fa89e] outline-none focus:border-[#00b894] focus:ring-2 focus:ring-[#00b894]/25 sm:text-lg"
              placeholder="operario1.cora@gmail.com"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label className="block text-sm font-semibold text-[#5c6f73]">Contraseña</label>
            <input
              className="w-full rounded-2xl border border-[#b8caca] bg-white p-4 text-base text-[#0f2424] placeholder:text-[#8fa89e] outline-none focus:border-[#00b894] focus:ring-2 focus:ring-[#00b894]/25 sm:text-lg"
              placeholder="Mínimo 6 caracteres"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              className="mt-3 w-full rounded-2xl bg-cora-primary py-4 text-3xl font-bold text-white disabled:opacity-70"
              disabled={loading}
            >
              {loading ? "Ingresando..." : "INICIAR SESIÓN"}
            </button>
            {error && <p className="text-base text-cora-error">{error}</p>}
          </form>
        </div>
        <p className="mt-8 text-center text-base text-slate-400">v1.0 · CORA Operativa</p>
      </div>
    </main>
  );
}

