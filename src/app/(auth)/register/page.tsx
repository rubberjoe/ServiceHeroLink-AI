"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { DemoButtons } from "@/components/DemoButtons";
import { signIn } from "next-auth/react";
import { Navbar } from "@/components/Navbar";
import { HeartHandshake } from "lucide-react";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultRole = searchParams.get("role") === "organization" ? "ORGANIZATION" : "STUDENT";

  const [role, setRole] = useState<"STUDENT" | "ORGANIZATION">(defaultRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [age, setAge] = useState(16);
  const [zipCode, setZipCode] = useState("");
  const [orgName, setOrgName] = useState("");
  const [parentConsent, setParentConsent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          age: role === "STUDENT" ? age : undefined,
          parentConsent: role === "STUDENT" && age < 18 ? parentConsent : undefined,
          zipCode: zipCode || undefined,
          orgName: role === "ORGANIZATION" ? orgName || name : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        setLoading(false);
        return;
      }

      const signInRes = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        setError("Account created but login failed. Please log in.");
        setLoading(false);
        return;
      }

      router.push(role === "STUDENT" ? "/dashboard" : "/org-dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white">
          <HeartHandshake className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
        <p className="mt-1 text-slate-600">Join ServiceHeroLink in under a minute, or try the demo first</p>
      </div>

      <div className="mb-6">
        <DemoButtons big />
      </div>
      <div className="mb-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-slate-400">
        <span className="h-px flex-1 bg-slate-200" /> or create your own account <span className="h-px flex-1 bg-slate-200" />
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="label">I am a...</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole("STUDENT")}
              className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                role === "STUDENT"
                  ? "border-brand-500 bg-brand-50 text-brand-700"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => setRole("ORGANIZATION")}
              className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                role === "ORGANIZATION"
                  ? "border-brand-500 bg-brand-50 text-brand-700"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Organization
            </button>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="name">
            {role === "STUDENT" ? "Full name" : "Your name"}
          </label>
          <input
            id="name"
            className="input"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        {role === "ORGANIZATION" && (
          <div>
            <label className="label" htmlFor="orgName">
              Organization name
            </label>
            <input
              id="orgName"
              className="input"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              required
            />
          </div>
        )}

        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="input"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="password">
            Password (min 6 characters)
          </label>
          <input
            id="password"
            type="password"
            className="input"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>

        {role === "STUDENT" && (
          <>
            <div>
              <label className="label" htmlFor="age">
                Age
              </label>
              <input
                id="age"
                type="number"
                className="input"
                value={age}
                onChange={(e) => setAge(parseInt(e.target.value) || 16)}
                min={13}
                max={120}
                required
              />
              <p className="mt-1 text-xs text-slate-500">Ages 13 and up. Open to everyone.</p>
            </div>
            <div>
              <label className="label" htmlFor="zip">
                ZIP code
              </label>
              <input
                id="zip"
                className="input"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value.replace(/\D/g, "").slice(0, 5))}
                placeholder="e.g. 60187"
                pattern="[0-9]{5}"
                maxLength={5}
                title="Enter a 5-digit ZIP code"
                autoComplete="postal-code"
              />
              <p className="mt-1 text-xs text-slate-500">
                We use ZIP codes for distance only — never your street address.
              </p>
            </div>
          </>
        )}

        {role === "ORGANIZATION" && (
          <div>
            <label className="label" htmlFor="zip">
              ZIP code
            </label>
            <input
              id="zip"
              className="input"
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value)}
              placeholder="e.g. 60187"
            />
          </div>
        )}

        {role === "STUDENT" && age < 18 && (
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="mt-1"
              checked={parentConsent}
              onChange={(e) => setParentConsent(e.target.checked)}
              required={age < 18}
            />
            <span>
              I confirm a parent or guardian is aware that I am creating this account
              and may volunteer through ServiceHeroLink.
            </span>
          </label>
        )}

        <p className="text-xs text-slate-500">
          After signing up you can add interests, skills, and availability on your profile
          to improve match scores.
        </p>

        <button
          type="submit"
          className="btn-primary w-full"
          disabled={loading || (role === "STUDENT" && age < 18 && !parentConsent)}
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Log in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
        <Suspense fallback={<div>Loading...</div>}>
          <RegisterForm />
        </Suspense>
      </div>
    </div>
  );
}
