import React from 'react';
import { OrchestratorResponse } from '../../../shared/types';

interface Props {
  response: OrchestratorResponse;
}

export const ResultsView: React.FC<Props> = ({ response }) => {
  return (
    <div className="card">
      <h2>Analysis Results</h2>
      <p><strong>Summary:</strong> {response.summary}</p>
      
      <h3>Execution Steps</h3>
      <div>
        {response.steps.map(step => (
          <div key={step.id} className={`step-item step-${step.status}`}>
            <div><strong>{step.agent.toUpperCase()}</strong>: {step.description}</div>
            <div style={{ fontSize: '0.9em', color: '#666' }}>{step.outputSummary}</div>
          </div>
        ))}
      </div>

      {response.kustoQueries.length > 0 && (
        <>
          <h3>Generated Kusto Queries</h3>
          {response.kustoQueries.map((q, i) => (
            <div key={i} style={{ background: '#f4f4f4', padding: '10px', borderRadius: '4px', marginBottom: '10px' }}>
              <div><em>{q.clusterName} / {q.database}</em></div>
              <pre style={{ overflowX: 'auto' }}>{q.query}</pre>
            </div>
          ))}
        </>
      )}

      {response.docsReferences.length > 0 && (
        <>
          <h3>Documentation</h3>
          <ul>
            {response.docsReferences.map((doc, i) => (
              <li key={i}>
                <a href={doc.url} target="_blank" rel="noreferrer">{doc.title}</a>
                <p>{doc.description}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      {response.icmDraftComment && (
        <>
          <h3>Draft ICM Comment</h3>
          <textarea readOnly value={response.icmDraftComment} rows={4} />
        </>
      )}
    </div>
  );
};
