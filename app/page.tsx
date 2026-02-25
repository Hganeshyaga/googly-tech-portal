"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "./lib/supabase";

export default function Home() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleLogin = async () => {
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Login successful!");
      router.push("/dashboard"); // 👉 GO TO DASHBOARD
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg border">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold">Googly Tech Staffing</h1>
          <p className="text-sm text-slate-500 mt-1">Secure portal login</p>
        </div>

        <label className="text-sm text-slate-600">Email</label>
        <input
          type="email"
          className="w-full mt-1 mb-4 rounded-lg border p-2"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@email.com"
        />

        <label className="text-sm text-slate-600">Password</label>
        <input
          type="password"
          className="w-full mt-1 mb-5 rounded-lg border p-2"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="********"
        />

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full rounded-lg bg-slate-900 text-white py-2"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>

        {message && (
          <p className="mt-4 text-center text-sm text-red-600">{message}</p>
        )}

        <p className="mt-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} Googly Tech Staffing
        </p>
      </div>
    </div>
  );
}