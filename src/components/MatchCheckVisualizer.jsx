import React from 'react';
import { CheckCircle2, XCircle, Route } from 'lucide-react';

export default function MatchCheckVisualizer({ evaluation }) {
  if (!evaluation || !Array.isArray(evaluation.conditions)) return null;

  const { matched, conditions, passedCount, totalConditions, routeSummary, explanation } = evaluation;

  return (
    <div className="space-y-4">
      {/* Summary Header */}
      <div
        className={`rounded-2xl border p-4 flex flex-wrap items-start justify-between gap-3 ${
          matched
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-rose-200 bg-rose-50 text-rose-900'
        }`}
      >
        <div className="flex items-start gap-3">
          {matched ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div>
            <h4 className="font-bold text-base">
              {matched ? 'Matching Successful!' : 'No Match — Condition(s) Failed'}
            </h4>
            <p className="mt-1 text-sm opacity-90">{explanation}</p>
          </div>
        </div>
        <span
          className={`badge text-xs px-3 py-1 ${
            matched ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {passedCount}/{totalConditions} Conditions Passed
        </span>
      </div>

      {/* 6 Condition Cards */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {conditions.map((cond, idx) => (
          <div
            key={cond.key}
            className={`rounded-xl border p-3.5 transition ${
              cond.passed
                ? 'border-emerald-200/90 bg-white'
                : 'border-rose-200 bg-rose-50/40'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {cond.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                )}
                <span className="text-xs font-bold text-slate-900">
                  {idx + 1}. {cond.label}
                </span>
              </div>
              <span
                className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                  cond.passed
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {cond.passed ? 'Pass' : 'Fail'}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
              <span>
                Expected: <strong className="text-slate-700">{cond.expected}</strong>
              </span>
              <span>
                Actual: <strong className="text-slate-700">{cond.actual}</strong>
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{cond.detail}</p>
          </div>
        ))}
      </div>

      {/* Route Preview */}
      {routeSummary && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex items-center gap-2.5 text-xs text-slate-700">
          <Route className={`h-4 w-4 shrink-0 ${matched ? 'text-brand-600' : 'text-slate-400'}`} />
          <span>
            <strong>Shared Route Status:</strong> {routeSummary}
          </span>
        </div>
      )}
    </div>
  );
}
