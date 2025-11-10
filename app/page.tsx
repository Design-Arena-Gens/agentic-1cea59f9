"use client";

import { useMemo, useState } from 'react';
import { Subjects, defaultSubjectInfo, detectSubjectFromText, SubjectInfo } from '@/lib/subjects';

export type AnalysisTopic = {
  name: string;
  weight: number; // frequency weight across sessions
  abcClass: 'A' | 'B' | 'C';
  sureShot: boolean;
  matchedModel: boolean;
};

export type AnalysisModule = {
  moduleName: string;
  topics: AnalysisTopic[];
};

export type SubjectAnalysis = {
  subject: string;
  group: 'III' | 'IV' | 'Unknown';
  type: 'Theory' | 'Practical' | 'Mixed';
  modules: AnalysisModule[];
};

export type AnalysisResponse = {
  summary: { totalPapers: number; totalMaterials: number };
  subjects: SubjectAnalysis[];
};

export default function HomePage() {
  const [papers, setPapers] = useState<File[]>([]);
  const [materials, setMaterials] = useState<File[]>([]);
  const [modelPaper, setModelPaper] = useState<File | null>(null);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const paperPreviews = useMemo(() => papers.map(f => ({ name: f.name, size: f.size })), [papers]);

  async function handleAnalyze() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      papers.forEach((f) => form.append('papers', f, f.name));
      materials.forEach((f) => form.append('materials', f, f.name));
      if (modelPaper) form.append('modelPaper', modelPaper, modelPaper.name);
      form.append('overrides', JSON.stringify(overrides));
      const res = await fetch('/api/analyze', { method: 'POST', body: form });
      if (!res.ok) throw new Error(`Analyze failed (${res.status})`);
      const data: AnalysisResponse = await res.json();
      setResult(data);
    } catch (e: any) {
      setError(e.message || 'Failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="row">
      <div className="col">
        <div className="card">
          <h3>1) Upload Past Papers (last 5 years, June & Dec)</h3>
          <input type="file" multiple accept="application/pdf" onChange={(e) => setPapers(Array.from(e.target.files || []))} />
          <p className="small">Tip: Include subject names or group in filenames to help detection.</p>
          <ul className="small">
            {paperPreviews.map(p => (
              <li key={p.name}>{p.name} ? {(p.size/1024/1024).toFixed(2)} MB</li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3>2) Upload Study Materials (by subject)</h3>
          <input type="file" multiple accept="application/pdf" onChange={(e) => setMaterials(Array.from(e.target.files || []))} />
        </div>

        <div className="card">
          <h3>3) Optional: Model Question Paper (Dec 2025)</h3>
          <input type="file" accept="application/pdf" onChange={(e) => setModelPaper((e.target.files && e.target.files[0]) || null)} />
        </div>

        <div className="card">
          <h3>Subject Overrides (optional)</h3>
          <p className="small">If auto-detection is off, force a subject for a filename key.</p>
          <OverrideEditor overrides={overrides} setOverrides={setOverrides} />
        </div>

        <div className="card">
          <button className="button" disabled={loading || (papers.length === 0 && materials.length === 0)} onClick={handleAnalyze}>
            {loading ? 'Analyzing?' : 'Analyze'}
          </button>
          {error && <p style={{ color: 'crimson' }}>{error}</p>}
        </div>
      </div>

      <div className="col">
        <div className="card">
          <h3>Output</h3>
          {!result && <p className="small">Results will appear here after analysis.</p>}
          {result && <ResultView data={result} />}
        </div>
      </div>
    </div>
  );
}

function OverrideEditor({ overrides, setOverrides }: { overrides: Record<string, string>; setOverrides: (v: Record<string, string>) => void }) {
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');

  function add() {
    if (!key || !value) return;
    setOverrides({ ...overrides, [key]: value });
    setKey('');
    setValue('');
  }

  return (
    <div>
      <div className="row">
        <div className="col"><input placeholder="filename snippet" value={key} onChange={(e) => setKey(e.target.value)} /></div>
        <div className="col">
          <select value={value} onChange={(e) => setValue(e.target.value)}>
            <option value="">Select subject</option>
            {Object.keys(defaultSubjectInfo).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div><button className="button" onClick={add}>Add</button></div>
      </div>
      <ul className="small">
        {Object.entries(overrides).map(([k, v]) => (
          <li key={k}><code>{k}</code> ? {v}</li>
        ))}
      </ul>
    </div>
  );
}

function ResultView({ data }: { data: AnalysisResponse }) {
  return (
    <div>
      <div className="small">{data.summary.totalPapers} papers, {data.summary.totalMaterials} materials processed.</div>
      {data.subjects.map((sub) => (
        <div key={sub.subject} className="card">
          <h4>{sub.subject} <span className="small">(Group {sub.group} ? {sub.type})</span></h4>
          <table className="table">
            <thead>
              <tr>
                <th style={{width: '22%'}}>Module</th>
                <th>Important Topics</th>
              </tr>
            </thead>
            <tbody>
              {sub.modules.map((mod) => (
                <tr key={mod.moduleName}>
                  <td>{mod.moduleName}</td>
                  <td>
                    {mod.topics.sort((a,b)=>b.weight-a.weight).map((t) => (
                      <div key={t.name} style={{ marginBottom: 6 }}>
                        <span className={`badge ${t.abcClass}`}>{t.abcClass}</span>
                        {t.sureShot && <span className="badge sureshot">Sure Shot</span>}
                        {t.matchedModel && <span className="badge high">Highly Important</span>}
                        <strong>{t.name}</strong>
                        <span className="small"> ? weight {t.weight.toFixed(2)}</span>
                      </div>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
