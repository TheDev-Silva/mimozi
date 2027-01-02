"use client";

import Link from "next/link";
import React, { Fragment, useEffect, useState, useCallback } from "react";
import { AdminOrder } from "../pedidos/page";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

type Period = "7d" | "30d" | "90d" | "all";

const PERIODS: [Period, string][] = [
  ["7d", "7 dias"],
  ["30d", "30 dias"],
  ["90d", "90 dias"],
  ["all", "Tudo"],
];

interface FinancePayment {
  id: string;
  mpPaymentId: string;
  orderId: string;
  status: string;
  method: string | null;
  amount: string;
  totalPaidAmount?: string | null;
  installments?: number | null;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  orderTotal: string;
  orderPaymentStatus: "AWAITING_PAYMENT" | "PARTIALLY_PAID" | "PAID";
  deliveryStatus: string;
  shippingMethod: string;
}

interface FinanceResponse {
  period: Period;
  summary: {
    confirmedRevenue: string;
    pendingBalance: string;
    totalShipping: string;
    avgTicket: string;
    approvedPaymentsCount: number;
    ordersCount: number;
    awaitingOrdersCount: number;
    partiallyPaidCount: number;
    paidOrdersCount: number;
  };
  byMethod: { method: string; count: number; amount: string }[];
  payments: FinancePayment[];
}

const formatBRL = (value: string | number) =>
  Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const METHOD_LABELS: Record<string, string> = {
  bank_transfer: "Pix",
  credit_card: "Crédito",
  debit_card: "Débito",
  account_money: "Saldo Mercado Pago",
};

const methodLabel = (method: string | null) =>
  method ? (METHOD_LABELS[method] ?? method) : "Não informado";

const ORDER_BADGES = {
  PAID: {
    label: "Pago",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  PARTIALLY_PAID: {
    label: "Sinal (50%)",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  AWAITING_PAYMENT: {
    label: "Aguardando",
    className: "bg-gray-100 text-gray-700 border-gray-200",
  },
};

// amount = valor da venda (recebido pela loja); totalPaid = o que o cliente pagou (com juros, se houver)
function installmentInfo(p: FinancePayment) {
  const installments = Math.max(1, Number(p.installments) || 1);
  const baseAmount = Number(p.amount) || 0;
  const rawTotalPaid =
    p.totalPaidAmount !== null && p.totalPaidAmount !== undefined
      ? Number(p.totalPaidAmount)
      : baseAmount;
  const totalPaid =
    Number.isFinite(rawTotalPaid) && rawTotalPaid > 0
      ? rawTotalPaid
      : baseAmount;

  return {
    installments,
    totalPaid,
    installmentValue: totalPaid / installments,
    interest: Math.max(0, totalPaid - baseAmount),
  };
}

function status(pi: FinancePayment) {
  const pedido = pi.deliveryStatus;

  return {
    pedido,
  };
}
function pedido(ped: AdminOrder) {
  const order = ped.id;
  return { order };
}

function downloadCsv(payments: FinancePayment[], period: Period) {
  const money = (v: number) => v.toFixed(2).replace(".", ",");
  const header = [
    "Data",
    "Pedido",
    "MP Payment ID",
    "Cliente",
    "Método",
    "Parcelas",
    "Total pago pelo cliente (BRL)",
    "Status Pagamento MP",
    "Valor (BRL)",
    "Status Pedido",
  ];
  const rows = payments.map((p) => {
    const info = installmentInfo(p);
    return [
      new Date(p.createdAt).toLocaleString("pt-BR"),
      p.orderId,
      p.mpPaymentId,
      p.customerName,
      methodLabel(p.method),
      info.installments,
      money(info.totalPaid),
      p.status,
      money(Number(p.amount)),
      p.orderPaymentStatus,
    ];
  });

  // Evita que o Excel execute um texto (ex.: nome do cliente) como fórmula
  const cell = (value: string | number) => {
    const text = String(value).replace(/^([=+\-@])/, "'$1");
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = [header, ...rows].map((r) => r.map(cell).join(";")).join("\n");

  // \uFEFF faz o Excel ler os acentos corretamente
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mimozi-financeiro-${period}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function Kpi({
  title,
  value,
  hint,
  color = "text-gray-900",
}: {
  title: string;
  value: string;
  hint: string;
  color?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-pink-100 p-5">
      <p className="text-xs font-bold uppercase text-gray-500">{title}</p>
      <p className={`text-2xl font-extrabold mt-1 ${color}`}>
        {formatBRL(value)}
      </p>
      <p className="text-xs text-gray-400 mt-1">{hint}</p>
    </div>
  );
}

function PaymentRow({ payment: p }: { payment: FinancePayment }) {
  const [open, setOpen] = useState(false);
  const badge =
    ORDER_BADGES[p.orderPaymentStatus] ?? ORDER_BADGES.AWAITING_PAYMENT;
  const info = installmentInfo(p);
  const isCard = p.method === "credit_card";
  const isInstallment = isCard && info.installments > 1;

  const toggle = () => setOpen((prev) => !prev);

  return (
    <Fragment>
      <tr className={`hover:bg-pink-50/30 ${isCard ? "" : ""}`}>
        <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
          {new Date(p.createdAt).toLocaleString("pt-BR")}
        </td>
        <td className="px-4 py-3 text-xs">
          <div className="font-bold text-gray-800">
            #{p.orderId.slice(0, 8).toUpperCase()}
          </div>
          <div className="text-gray-400">MP: {p.mpPaymentId}</div>
        </td>
        <td className="px-4 py-3 text-xs">
          <div className="font-semibold text-gray-800">{p.customerName}</div>
          <div className="text-gray-400">{p.customerEmail}</div>
        </td>
        <td
          className="px-4 py-3 text-xs font-medium text-gray-700"
          onClick={isCard ? toggle : undefined}
        >
          {isCard ? (
            <button
              type="button"
              aria-expanded={open}
              onClick={(e) => {
                e.stopPropagation();
                toggle();
              }}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 cursor-pointer transition ${
                isInstallment
                  ? "bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {isInstallment
                ? `Crédito (${info.installments}x)`
                : "Crédito (1x)"}
              <span>{open ? "▴" : "▾"}</span>
            </button>
          ) : (
            methodLabel(p.method)
          )}
        </td>
        <td className="px-4 py-3 text-xs font-semibold text-gray-800">
          {p.status}
        </td>
        <td className="px-4 py-3">
          <span
            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
          >
            {badge.label}
          </span>
        </td>
        <td className="px-4 py-3 text-right font-extrabold text-gray-900 whitespace-nowrap">
          {formatBRL(p.amount)}
        </td>
      </tr>

      {isCard && open && (
        <tr className="bg-slate-50 w-full relative">
          <td colSpan={7} className="px-4 py-3 text-xs text-slate-600">
            <div className="flex flex-wrap gap-6">
              <span>
                <strong>Valor da venda:</strong> {formatBRL(p.amount)}
              </span>
              <span>
                <strong>Parcelamento:</strong> {info.installments}x de{" "}
                {formatBRL(info.installmentValue)}
              </span>
              <span>
                <strong>Total pago pelo cliente:</strong>{" "}
                {formatBRL(info.totalPaid)}
              </span>
              {info.interest > 0 && (
                <span>
                  <strong>Acréscimo MP:</strong> {formatBRL(info.interest)}
                </span>
              )}
              <Link
                href={`/dashboard-admin/pedido-details/${p.orderId}`}
                className="right-4 flex flex-row absolute bg-primary/80 p-4 py-2.5 rounded-2xl text-white cursor-pointer gap-1"
              >
                <span className="text-[9px] font-bold text-white">
                  Status do Pedido
                </span>
                <span className="text-[9px] font-bold text-black">
                  {status(p).pedido}
                </span>
              </Link>
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  );
}

export default function AdminFinancePage() {
  const [period, setPeriod] = useState<Period>("30d");
  const [data, setData] = useState<FinanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadFinance = useCallback(
    async (selected: Period, signal: AbortSignal) => {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("@mimozi_token");
        const res = await fetch(`${API_URL}/admin/finance?period=${selected}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          signal,
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Falha ao carregar dados financeiros.");
        }
        setData(await res.json());
      } catch (err) {
        if (signal.aborted) return;
        setData(null);
        setError(err instanceof Error ? err.message : "Erro inesperado.");
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    [],
  );

  // Cancela a busca anterior ao trocar de período
  useEffect(() => {
    const controller = new AbortController();
    loadFinance(period, controller.signal);
    return () => controller.abort();
  }, [period, loadFinance]);

  return (
    <div className="min-h-screen bg-[#fdf8fc] p-6 font-fredoka">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">
              Financeiro — Mimozi
            </h1>
            <p className="text-sm text-gray-500">
              Receita confirmada via Mercado Pago, saldos pendentes e status dos
              pedidos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PERIODS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  period === key
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => data && downloadCsv(data.payments, period)}
              disabled={loading || !data?.payments.length}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gray-900 text-white disabled:opacity-40 cursor-pointer"
            >
              Exportar CSV
            </button>
          </div>
        </div>

        {loading && (
          <div className="bg-white rounded-2xl border border-pink-100 p-8 text-center text-sm text-gray-500">
            Carregando métricas financeiras...
          </div>
        )}

        {error && !loading && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm font-medium">
            {error}
          </div>
        )}

        {data && !loading && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Kpi
                title="Receita Confirmada"
                value={data.summary.confirmedRevenue}
                hint={`${data.summary.approvedPaymentsCount} pagamento(s) aprovado(s)`}
                color="text-emerald-700"
              />
              <Kpi
                title="Saldo a Receber"
                value={data.summary.pendingBalance}
                hint={`${data.summary.partiallyPaidCount} sinal(is) • ${data.summary.awaitingOrdersCount} pendente(s)`}
                color="text-amber-600"
              />
              <Kpi
                title="Ticket Médio (Aprovado)"
                value={data.summary.avgTicket}
                hint={`${data.summary.paidOrdersCount} pedido(s) quitado(s)`}
              />
              <Kpi
                title="Fretes nos Pedidos"
                value={data.summary.totalShipping}
                hint={`${data.summary.ordersCount} pedido(s) no período`}
              />
            </div>

            <div className="bg-white rounded-2xl border border-pink-100 p-5 space-y-3">
              <h2 className="text-sm font-bold uppercase text-gray-700">
                Receita por Meio de Pagamento
              </h2>
              {data.byMethod.length === 0 ? (
                <p className="text-sm text-gray-400">
                  Nenhum pagamento aprovado no período selecionado.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {data.byMethod.map((item) => (
                    <div
                      key={item.method}
                      className="rounded-xl border border-gray-100 bg-[#fdf8fc] p-4 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-bold text-gray-800">
                          {methodLabel(item.method)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {item.count} transação(ões)
                        </p>
                      </div>
                      <p className="text-sm font-extrabold text-gray-900">
                        {formatBRL(item.amount)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-pink-100 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <h2 className="text-sm font-bold uppercase text-gray-700">
                  Lançamentos de Pagamento
                </h2>
              </div>

              {data.payments.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-400">
                  Nenhum pagamento registrado neste período.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        {[
                          "Data",
                          "Pedido / MP ID",
                          "Cliente",
                          "Método",
                          "Status MP",
                          "Pedido",
                        ].map((h) => (
                          <th key={h} className="px-4 py-3">
                            {h}
                          </th>
                        ))}
                        <th className="px-4 py-3 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {data.payments.map((p) => (
                        <PaymentRow key={p.id} payment={p} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
