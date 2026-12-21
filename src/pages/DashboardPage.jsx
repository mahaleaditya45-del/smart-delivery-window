import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid,
} from 'recharts';
import {
  Play,
  RotateCcw,
  TrendingDown,
  PackageCheck,
  Percent,
  IndianRupee,
  Truck,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useApp } from '../context/AppContext.jsx';
import MatchCheckVisualizer from '../components/MatchCheckVisualizer.jsx';
import { formatINRFromPaise, formatDateTime } from '../utils/format.js';

const DEFAULT_SIM_INPUT = {
  subtotalA: 45,
  subtotalB: 54,
  zoneA: 'Campus Zone 1',
  zoneB: 'Campus Zone 1',
  storeA: 'Store A',
  storeB: 'Store A',
  windowA: '4 PM – 6 PM',
  windowB: '4 PM – 6 PM',
  weightA: 0.8,
  weightB: 0.74,
  riderCapacityAvailable: true,
  routeFeasible: true,
};

export default function DashboardPage() {
  const { meta, resetAllDemoData, pushToast } = useApp();
  const [analytics, setAnalytics] = useState(null);
  const [scenarios, setScenarios] = useState([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState('scenario-1');
  const [simInput, setSimInput] = useState(DEFAULT_SIM_INPUT);
  const [simResult, setSimResult] = useState(null);
  const [simRunning, setSimRunning] = useState(false);

  const zones = meta?.zones || [];
  const stores = meta?.stores || [];
  const windows = meta?.windows || [];

  const loadAnalyticsAndScenarios = useCallback(async () => {
    try {
      const [aRes, sRes] = await Promise.all([
        api.getDashboardAnalytics(),
        api.getSimulatorScenarios(),
      ]);
      setAnalytics(aRes.data);
      setScenarios(sRes.data || []);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast]);

  const runSimulation = useCallback(
    async (inputs = simInput) => {
      setSimRunning(true);
      try {
        const res = await api.simulateMatching({
          ...inputs,
          subtotalA: Number(inputs.subtotalA) || 0,
          subtotalB: Number(inputs.subtotalB) || 0,
          weightA: Number(inputs.weightA) || 0.7,
          weightB: Number(inputs.weightB) || 0.7,
        });
        setSimResult(res.data);
      } catch (err) {
        pushToast(err.message, 'error');
      } finally {
        setSimRunning(false);
      }
    },
    [simInput, pushToast]
  );

  useEffect(() => {
    loadAnalyticsAndScenarios();
    runSimulation(DEFAULT_SIM_INPUT);
  }, []);

  const applyScenario = (scenario) => {
    setSelectedScenarioId(scenario.id);
    setSimInput({ ...scenario.inputs });
    runSimulation(scenario.inputs);
  };

  const handleResetScenario = () => {
    setSelectedScenarioId('scenario-1');
    setSimInput(DEFAULT_SIM_INPUT);
    runSimulation(DEFAULT_SIM_INPUT);
  };

  const handleResetAll = async () => {
    await resetAllDemoData();
    await loadAnalyticsAndScenarios();
  };

  const kpis = analytics?.kpis;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="badge bg-brand-50 text-brand-700 border border-brand-200 mb-1.5">
            <Sparkles className="h-3 w-3" /> Hackathon Judge Console
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Demo Analytics &amp; Matching Simulator
          </h1>
          <p className="text-sm text-slate-500">
            Live metrics computed from stored orders/matches, plus a 7-scenario simulator running the real backend engines.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={loadAnalyticsAndScenarios} className="btn-secondary text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Stats
          </button>
          <button onClick={handleResetAll} className="btn-secondary text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      {kpis && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {[
            { label: 'Total Demo Orders', value: kpis.totalDemoOrders, sub: `${kpis.searchingOrders} waiting`, icon: PackageCheck, color: 'text-slate-900' },
            { label: 'Matched Orders', value: kpis.successfullyMatchedOrders, sub: `${kpis.totalMatches} shared routes`, icon: Truck, color: 'text-emerald-600' },
            { label: 'Unmatched Orders', value: kpis.unmatchedOrders, sub: 'Normal / searching', icon: TrendingDown, color: 'text-amber-600' },
            { label: 'Matching Rate', value: `${kpis.matchingSuccessRate}%`, sub: 'Of Smart Window orders', icon: Percent, color: 'text-brand-600' },
            { label: 'Total Savings', value: formatINRFromPaise(kpis.totalCustomerSavingsPaise), sub: `${kpis.tripsSaved} rider trip(s) saved`, icon: IndianRupee, color: 'text-emerald-700' },
          ].map((kpi) => (
            <div key={kpi.label} className="card p-4 space-y-1">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>{kpi.label}</span>
                <kpi.icon className="h-4 w-4 text-slate-400" />
              </div>
              <div className={`text-2xl font-extrabold ${kpi.color}`}>{kpi.value}</div>
              <div className="text-[11px] text-slate-500">{kpi.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* Secondary KPIs Strip */}
      {kpis && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          <div className="card p-3">
            <div className="text-[11px] text-slate-500">Combined Product Value</div>
            <div className="text-base font-bold text-slate-900">
              {formatINRFromPaise(kpis.totalCombinedProductValuePaise)}
            </div>
          </div>
          <div className="card p-3">
            <div className="text-[11px] text-slate-500">Delivery Cost Before</div>
            <div className="text-base font-bold text-rose-600">
              {formatINRFromPaise(kpis.deliveryCostBeforeMatchingPaise)}
            </div>
          </div>
          <div className="card p-3">
            <div className="text-[11px] text-slate-500">Delivery Cost After</div>
            <div className="text-base font-bold text-emerald-600">
              {formatINRFromPaise(kpis.deliveryCostAfterMatchingPaise)}
            </div>
          </div>
          <div className="card p-3">
            <div className="text-[11px] text-slate-500">Free Delivery Orders</div>
            <div className="text-base font-bold text-emerald-700">
              {kpis.ordersReceivingFreeDelivery}
            </div>
          </div>
          <div className="card p-3 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-slate-500">Shared ₹15 Orders</div>
            <div className="text-base font-bold text-brand-600">
              {kpis.ordersReceivingSharedDelivery}
            </div>
          </div>
        </div>
      )}

      {/* Charts */}
      {analytics?.charts && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="card p-5 lg:col-span-7">
            <h2 className="text-base font-bold text-slate-900 mb-1">
              Delivery Cost Impact (INR)
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Includes delivery &amp; small-cart fees before vs after Smart Delivery Window matching.
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.charts.costComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip formatter={(val) => [`₹${val}`, 'Amount']} />
                  <Bar dataKey="cost" radius={[8, 8, 0, 0]}>
                    <Cell fill="#94a3b8" />
                    <Cell fill="#f97316" />
                    <Cell fill="#10b981" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-5 lg:col-span-5">
            <h2 className="text-base font-bold text-slate-900 mb-1">Orders by Pricing Tier</h2>
            <p className="text-xs text-slate-500 mb-4">Distribution across stored demo orders.</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.charts.tierBreakdown}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {analytics.charts.tierBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ==================== INTERACTIVE MATCHING SIMULATOR ==================== */}
      <section className="card p-5 sm:p-6 space-y-6 border-2 border-brand-200/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Interactive Matching Simulator
            </h2>
            <p className="text-xs text-slate-500">
              Modify any parameter below or pick one of the 7 preset scenarios. Results come live from <code>POST /api/matching/simulate</code>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleResetScenario} className="btn-secondary text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> Reset Scenario
            </button>
            <button
              onClick={() => runSimulation(simInput)}
              disabled={simRunning}
              className="btn-primary text-xs"
            >
              <Play className="h-3.5 w-3.5" /> {simRunning ? 'Running...' : 'Run Matching'}
            </button>
          </div>
        </div>

        {/* 7 Preset Scenario Buttons */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {scenarios.map((s) => {
            const active = selectedScenarioId === s.id;
            const isSuccess = s.expectedBadge.startsWith('SUCCESS');
            return (
              <button
                key={s.id}
                onClick={() => applyScenario(s)}
                className={`text-left rounded-xl border p-3 transition ${
                  active
                    ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500/30'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-slate-500">{s.code}</span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isSuccess ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {isSuccess ? 'MATCH' : 'NO MATCH'}
                  </span>
                </div>
                <div className="mt-1 text-xs font-bold text-slate-900 leading-snug">{s.title}</div>
                <div className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">{s.summary}</div>
              </button>
            );
          })}
        </div>

        {/* Interactive Controls */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Customer A Config */}
          <div className="rounded-2xl border border-brand-200 bg-brand-50/30 p-4 space-y-3">
            <h3 className="text-sm font-bold text-brand-800">Customer A Parameters</h3>
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Product Basket Value</span>
                <span className="text-brand-700">₹{simInput.subtotalA}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="10"
                  max="250"
                  value={simInput.subtotalA}
                  onChange={(e) => setSimInput({ ...simInput, subtotalA: Number(e.target.value) })}
                  className="flex-1 accent-brand-500"
                />
                <input
                  type="number"
                  min="0"
                  max="5000"
                  value={simInput.subtotalA}
                  onChange={(e) => setSimInput({ ...simInput, subtotalA: Number(e.target.value) })}
                  className="input-field w-20 py-1 text-center text-xs font-bold"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">Zone</label>
                <select
                  value={simInput.zoneA}
                  onChange={(e) => setSimInput({ ...simInput, zoneA: e.target.value })}
                  className="input-field py-1.5 text-xs"
                >
                  {zones.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">Store</label>
                <select
                  value={simInput.storeA}
                  onChange={(e) => setSimInput({ ...simInput, storeA: e.target.value })}
                  className="input-field py-1.5 text-xs"
                >
                  {stores.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">Window</label>
                <select
                  value={simInput.windowA}
                  onChange={(e) => setSimInput({ ...simInput, windowA: e.target.value })}
                  className="input-field py-1.5 text-xs"
                >
                  {windows.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Customer B Config */}
          <div className="rounded-2xl border border-teal-200 bg-teal-50/30 p-4 space-y-3">
            <h3 className="text-sm font-bold text-teal-800">Customer B Parameters</h3>
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Product Basket Value</span>
                <span className="text-teal-700">₹{simInput.subtotalB}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="10"
                  max="250"
                  value={simInput.subtotalB}
                  onChange={(e) => setSimInput({ ...simInput, subtotalB: Number(e.target.value) })}
                  className="flex-1 accent-teal-600"
                />
                <input
                  type="number"
                  min="0"
                  max="5000"
                  value={simInput.subtotalB}
                  onChange={(e) => setSimInput({ ...simInput, subtotalB: Number(e.target.value) })}
                  className="input-field w-20 py-1 text-center text-xs font-bold"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">Zone</label>
                <select
                  value={simInput.zoneB}
                  onChange={(e) => setSimInput({ ...simInput, zoneB: e.target.value })}
                  className="input-field py-1.5 text-xs"
                >
                  {zones.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">Store</label>
                <select
                  value={simInput.storeB}
                  onChange={(e) => setSimInput({ ...simInput, storeB: e.target.value })}
                  className="input-field py-1.5 text-xs"
                >
                  {stores.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">Window</label>
                <select
                  value={simInput.windowB}
                  onChange={(e) => setSimInput({ ...simInput, windowB: e.target.value })}
                  className="input-field py-1.5 text-xs"
                >
                  {windows.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Operational Toggles */}
        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs">
          <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={simInput.riderCapacityAvailable}
              onChange={(e) => setSimInput({ ...simInput, riderCapacityAvailable: e.target.checked })}
              className="h-4 w-4 accent-brand-500 rounded"
            />
            Rider Capacity Available
          </label>
          <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={simInput.routeFeasible}
              onChange={(e) => setSimInput({ ...simInput, routeFeasible: e.target.checked })}
              className="h-4 w-4 accent-brand-500 rounded"
            />
            Route Feasibility Satisfied
          </label>
          <span className="ml-auto font-bold text-slate-900">
            Combined Product Value: ₹{(Number(simInput.subtotalA) || 0) + (Number(simInput.subtotalB) || 0)}
          </span>
        </div>

        {/* Results */}
        {simResult && (
          <div className="space-y-5">
            <MatchCheckVisualizer evaluation={simResult} />

            {/* Pricing Comparison Result */}
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5">
                <div className="font-bold text-slate-800 text-sm">Original Normal Bills</div>
                <div className="flex justify-between">
                  <span>Customer A</span>
                  <span className="font-semibold">{formatINRFromPaise(simResult.pricing.originalBills.customerA.finalAmountPaise)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Customer B</span>
                  <span className="font-semibold">{formatINRFromPaise(simResult.pricing.originalBills.customerB.finalAmountPaise)}</span>
                </div>
                <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-slate-900 text-sm">
                  <span>Original Combined</span>
                  <span>{formatINRFromPaise(simResult.pricing.originalBills.combinedPaise)}</span>
                </div>
              </div>

              <div className={`rounded-xl border p-4 text-xs space-y-1.5 ${
                simResult.matched ? 'border-emerald-200 bg-emerald-50/70' : 'border-slate-200 bg-white'
              }`}>
                <div className="font-bold text-slate-900 text-sm">
                  {simResult.matched ? 'Revised Smart Window Bills' : 'Unchanged Normal Bills'}
                </div>
                <div className="flex justify-between">
                  <span>Customer A ({formatINRFromPaise(simResult.pricing.revisedBills.customerA.deliveryFeePaise)} del + ₹9 handling)</span>
                  <span className="font-bold">{formatINRFromPaise(simResult.pricing.revisedBills.customerA.finalAmountPaise)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Customer B ({formatINRFromPaise(simResult.pricing.revisedBills.customerB.deliveryFeePaise)} del + ₹9 handling)</span>
                  <span className="font-bold">{formatINRFromPaise(simResult.pricing.revisedBills.customerB.finalAmountPaise)}</span>
                </div>
                <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-slate-900 text-sm">
                  <span>Final Combined</span>
                  <span>{formatINRFromPaise(simResult.pricing.revisedBills.combinedPaise)}</span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900 text-white p-4 flex flex-col justify-center text-center">
                <div className="text-xs text-slate-300">
                  Tier: {simResult.appliedPricingTier === 'free_delivery' ? 'Free Delivery (≥₹149)' : simResult.appliedPricingTier === 'shared_15' ? 'Shared ₹15 (≥₹99)' : 'Normal Pricing'}
                </div>
                <div className={`mt-1 text-3xl font-extrabold ${simResult.matched ? 'text-emerald-400' : 'text-slate-300'}`}>
                  {formatINRFromPaise(simResult.pricing.savings.totalSavingsPaise)}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  Total Savings ({simResult.pricing.savings.percentageSavings}%)
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Recent Stored Matches Table */}
      {analytics?.recentMatches?.length > 0 && (
        <section className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">Stored Matched Routes</h2>
            <p className="text-xs text-slate-500">Anonymized route records from the database (no private item lists shown).</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">Match ID</th>
                  <th className="px-4 py-3">Paired Orders</th>
                  <th className="px-4 py-3">Zone / Store</th>
                  <th className="px-4 py-3">Window</th>
                  <th className="px-4 py-3">Combined Value</th>
                  <th className="px-4 py-3">Pricing Tier</th>
                  <th className="px-4 py-3">Savings</th>
                  <th className="px-4 py-3">Matched At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.recentMatches.map((m) => (
                  <tr key={m.matchId} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{m.matchId}</td>
                    <td className="px-4 py-3 font-mono text-[11px]">{m.orderAId} + {m.orderBId}</td>
                    <td className="px-4 py-3">{m.deliveryZone} • {m.fulfilmentStore}</td>
                    <td className="px-4 py-3">{m.deliveryWindow}</td>
                    <td className="px-4 py-3 font-semibold">₹{m.combinedProductValue}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${
                        m.appliedPricingTier === 'free_delivery'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-brand-100 text-brand-700'
                      }`}>
                        {m.appliedPricingTier === 'free_delivery' ? 'Free Delivery' : '₹15 Shared'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700">₹{m.totalSavings}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDateTime(m.matchedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
