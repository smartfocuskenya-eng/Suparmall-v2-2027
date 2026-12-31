'use client';

import { FLOWS } from '@/lib/flows';

interface FlowStepperProps {
  flowKey: string;
  current?: number;
  title?: string;
}

export default function FlowStepper({ flowKey, current = 3, title }: FlowStepperProps) {
  const f = FLOWS[flowKey] || FLOWS.shop;
  return (
    <div>
      {title ? <h4 style={{ marginBottom: 14 }}>{title}</h4> : null}
      <div className="lf">
        {f.steps.map((step, i) => (
          <div key={step} className={`lf-step ${i < current ? 'done' : i === current ? 'on' : ''}`}>
            <div className="lf-n">{i < current ? '✓' : i + 1}</div>
            <div>
              <b>{step}</b>
              <span>{i === current ? 'current step' : i < current ? 'done' : 'pending'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
