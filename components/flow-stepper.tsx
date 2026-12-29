'use client';

import { FLOWS } from '@/lib/flows';

interface FlowStepperProps {
  flowKey: string;
  current?: number;
  title?: string;
}

export function FlowStepper({ flowKey, current = 3, title }: FlowStepperProps) {
  const f = FLOWS[flowKey] || FLOWS.shop;
  
  return (
    <div>
      {title ? <h4 style={{ marginBottom: 14 }}>{title}</h4> : null}
      <div className="flow-stepper">
        {f.steps.map((step, i) => (
          <div 
            key={step} 
            className={`flow-step ${i < current ? 'done' : i === current ? 'active' : 'pending'}`}
          >
            <div className="flow-step-number">
              {i < current ? '✓' : i + 1}
            </div>
            <div className="flow-step-content">
              <div className="flow-step-title">{step}</div>
              <div className="flow-step-status">
                {i === current ? 'current step' : i < current ? 'done' : 'pending'}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
