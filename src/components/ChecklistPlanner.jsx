import React, { useMemo, useState } from 'react';
import { Check, ClipboardCopy, ArrowRight } from 'lucide-react';
import { propertyOptions, stageOptions, getChecklistItems } from '../data/checklistPresets';

export function ChecklistPlanner({ t, onLoadChecklist }) {
  const [propertyId, setPropertyId] = useState('2bhk');
  const [stageId, setStageId] = useState('full');
  const [copied, setCopied] = useState(false);

  const items = useMemo(() => getChecklistItems(propertyId, stageId), [propertyId, stageId]);
  const propLabel = propertyOptions.find((p) => p.id === propertyId)?.label || '';
  const stageLabel = stageOptions.find((s) => s.id === stageId)?.label || '';

  const textSummary = `${propLabel} — ${stageLabel}\n${items
    .map((line, i) => `${i + 1}. ${line}`)
    .join('\n')}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(textSummary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="planner" className="section section--paper-2">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">{t.planner.eyebrow}</span>
          <h2 className="section-title">{t.planner.title}</h2>
          <p className="section-lede">{t.planner.lede}</p>
        </div>

        <div className="planner-layout">
          <div className="planner-controls">
            <div>
              <span className="control-label">{t.planner.stepProperty}</span>
              <div className="option-wrap" role="group" aria-label={t.planner.stepProperty}>
                {propertyOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="chip"
                    aria-pressed={propertyId === opt.id}
                    onClick={() => setPropertyId(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="control-label">{t.planner.stepStage}</span>
              <div className="option-wrap" role="group" aria-label={t.planner.stepStage}>
                {stageOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="chip"
                    aria-pressed={stageId === opt.id}
                    onClick={() => setStageId(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="checklist-panel">
            <div className="checklist-panel__head">
              <h3>
                {propLabel} · {stageLabel}
              </h3>
              <span className="eyebrow tabular">{items.length} items</span>
            </div>

            <ul className="checklist-rows">
              {items.map((item) => (
                <li key={item}>
                  <Check size={16} className="checklist-icon" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="checklist-actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() =>
                  onLoadChecklist({
                    requirement: `${propLabel} — ${stageLabel}`,
                    message: textSummary,
                  })
                }
              >
                <span>{t.planner.loadBtn}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>

              <button type="button" className="btn btn--outline" onClick={handleCopy}>
                {copied ? <Check size={16} aria-hidden="true" /> : <ClipboardCopy size={16} aria-hidden="true" />}
                <span>{copied ? t.planner.copiedBtn : t.planner.copyBtn}</span>
              </button>
            </div>

            <p className="footnote">{t.planner.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
