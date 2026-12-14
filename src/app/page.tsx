"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Home,
  ShieldCheck,
  Sparkles,
  CreditCard,
  PlusCircle,
  Send,
  CheckCircle2,
  Building2,
} from "lucide-react";

interface Property {
  id: string;
  title: string;
  location: string;
  landlordName: string;
  landlordVerified: boolean;
  annualRentUsd: number;
  depositUsd: number;
  bedrooms: number;
  features: string[];
  status: "AVAILABLE" | "RESERVED";
  lastPaymentSessionId: string | null;
}

function DirectRentContent() {
  const searchParams = useSearchParams();
  const reservedStatus = searchParams.get("reserved");

  const [properties, setProperties] = useState<Property[]>([]);
  const [loadingProps, setLoadingProps] = useState(true);
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);

  // AI Concierge state
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<
    Array<{
      role: "user" | "assistant";
      text: string;
      recommendedPropertyId?: string | null;
    }>
  >([
    {
      role: "assistant",
      text: "Hi! I'm DirectRent AI. Tell me what kind of home you need—like budget, bedrooms, or neighborhood—and I'll match you directly with verified landlords with zero agent fees.",
    },
  ]);

  // Add Landlord Property form state
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [landlordName, setLandlordName] = useState("");
  const [bedrooms, setBedrooms] = useState("2");
  const [annualRentUsd, setAnnualRentUsd] = useState("700");
  const [depositUsd, setDepositUsd] = useState("150");
  const [creatingProp, setCreatingProp] = useState(false);

  async function loadProperties() {
    setLoadingProps(true);
    try {
      const res = await fetch("/api/properties", { cache: "no-store" });
      const data = await res.json();
      setProperties(data.properties || []);
    } finally {
      setLoadingProps(false);
    }
  }

  useEffect(() => {
    loadProperties();
  }, [reservedStatus]);

  async function handleCheckout(
    propertyId: string,
    paymentType: "deposit" | "full_rent"
  ) {
    setCheckingOutId(`${propertyId}:${paymentType}`);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, paymentType }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || "Could not start Stripe Checkout");
      }
    } finally {
      setCheckingOutId(null);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsg = chatInput.trim();
    setChatInput("");
    setMessages((prev) => [...prev, { role: "user", text: userMsg }]);
    setChatLoading(true);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "I couldn't process that request.",
          recommendedPropertyId: data.recommendedPropertyId || null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Sorry, I had trouble reaching the housing concierge right now.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  async function handleAddProperty(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !location.trim() || !landlordName.trim()) return;
    setCreatingProp(true);
    try {
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          location,
          landlordName,
          bedrooms: Number(bedrooms),
          annualRentUsd: Number(annualRentUsd),
          depositUsd: Number(depositUsd),
        }),
      });
      if (res.ok) {
        setTitle("");
        setLocation("");
        setLandlordName("");
        await loadProperties();
      }
    } finally {
      setCreatingProp(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Home className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight">DirectRent AI</h1>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  Zero Agent Fee
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Agentic Tenant-to-Landlord Housing & Stripe Escrow Checkout
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
            <span>Powered by Gemini + Stripe Checkout Webhooks</span>
          </div>
        </div>
      </header>

      {/* Banner after Stripe redirect */}
      {reservedStatus === "success" && (
        <div className="mx-auto mt-6 max-w-7xl px-6">
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <strong>Payment completed in Stripe!</strong> If your Stripe CLI
              webhook listener is running, the property status updates to{" "}
              <strong>RESERVED</strong> automatically.
            </div>
          </div>
        </div>
      )}

      {reservedStatus === "cancelled" && (
        <div className="mx-auto mt-6 max-w-7xl px-6">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Checkout was cancelled. No payment was taken and the property remains
            available.
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-12">
        {/* Left: Property Listings + Landlord Form */}
        <div className="space-y-8 lg:col-span-7">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Direct Landlord Properties
              </h2>
              <button
                onClick={loadProperties}
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                Refresh listings
              </button>
            </div>

            {loadingProps ? (
              <p className="text-sm text-slate-500">Loading properties...</p>
            ) : (
              <div className="space-y-4">
                {properties.map((prop) => {
                  const isReserved = prop.status === "RESERVED";
                  return (
                    <div
                      key={prop.id}
                      className="rounded-2xl border bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900">
                              {prop.title}
                            </h3>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                isReserved
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {prop.status}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-slate-600">
                            {prop.location} • {prop.bedrooms} bed • Direct
                            Landlord: <strong>{prop.landlordName}</strong>
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-slate-900">
                            ${prop.annualRentUsd}/yr
                          </div>
                          <div className="text-xs text-slate-500">
                            ${prop.depositUsd} refundable deposit
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {prop.features.map((feat) => (
                          <span
                            key={feat}
                            className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700"
                          >
                            {feat}
                          </span>
                        ))}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                        <span className="text-xs font-medium text-emerald-700">
                          ✓ $0 Agent / Finder Fee
                        </span>

                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={
                              isReserved ||
                              checkingOutId === `${prop.id}:deposit`
                            }
                            onClick={() => handleCheckout(prop.id, "deposit")}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-600 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            {isReserved
                              ? "Reserved"
                              : checkingOutId === `${prop.id}:deposit`
                              ? "Redirecting..."
                              : `Reserve Deposit ($${prop.depositUsd})`}
                          </button>

                          <button
                            disabled={
                              isReserved ||
                              checkingOutId === `${prop.id}:full_rent`
                            }
                            onClick={() => handleCheckout(prop.id, "full_rent")}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            {isReserved
                              ? "Reserved"
                              : checkingOutId === `${prop.id}:full_rent`
                              ? "Redirecting..."
                              : `Pay Full Rent ($${prop.annualRentUsd})`}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Landlord Direct Listing Form */}
          <section className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-semibold">
                List a Property Directly (Landlord Portal)
              </h2>
            </div>
            <form
              onSubmit={handleAddProperty}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <input
                type="text"
                required
                placeholder="Property title (e.g. 2-Bed Flat)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Location (e.g. Fate Road, Ilorin)"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Landlord full name"
                value={landlordName}
                onChange={(e) => setLandlordName(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={1}
                max={10}
                required
                placeholder="Bedrooms"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={50}
                required
                placeholder="Annual rent (USD)"
                value={annualRentUsd}
                onChange={(e) => setAnnualRentUsd(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={10}
                required
                placeholder="Deposit (USD)"
                value={depositUsd}
                onChange={(e) => setDepositUsd(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={creatingProp}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 sm:col-span-2"
              >
                <PlusCircle className="h-4 w-4" />
                {creatingProp ? "Publishing..." : "Publish Direct Listing"}
              </button>
            </form>
          </section>
        </div>

        {/* Right: AI Housing Concierge */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 flex h-[600px] flex-col rounded-2xl border bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b px-5 py-4">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              <div>
                <h2 className="text-base font-semibold">AI Housing Concierge</h2>
                <p className="text-xs text-slate-500">
                  Matches tenants to direct landlords & triggers Stripe checkout
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {messages.map((m, idx) => {
                const recProp = m.recommendedPropertyId
                  ? properties.find((p) => p.id === m.recommendedPropertyId)
                  : null;

                return (
                  <div
                    key={idx}
                    className={`flex flex-col ${
                      m.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                        m.role === "user"
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      {m.text}
                    </div>

                    {recProp && recProp.status === "AVAILABLE" && (
                      <div className="mt-2 w-[85%] rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
                        <div className="text-xs font-semibold text-indigo-900">
                          Recommended: {recProp.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">
                          ${recProp.annualRentUsd}/yr • Deposit $
                          {recProp.depositUsd}
                        </div>
                        <button
                          onClick={() => handleCheckout(recProp.id, "deposit")}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Reserve Deposit (${recProp.depositUsd}) via Stripe
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {chatLoading && (
                <div className="text-xs text-slate-500">
                  Concierge is checking verified listings...
                </div>
              )}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex items-center gap-2 border-t p-3"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask for a 2-bed in Tanke or under $500..."
                className="flex-1 rounded-lg border px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="inline-flex items-center justify-center rounded-lg bg-indigo-600 p-2.5 text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading DirectRent AI...</div>}>
      <DirectRentContent />
    </Suspense>
  );
}