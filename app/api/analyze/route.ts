import { NextRequest } from 'next/server';
import { z } from 'zod';
import { extractPdfText } from '@/lib/pdf';
import { runAnalysis } from '@/lib/analyze';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const OverridesSchema = z.record(z.string());

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const paperFiles = form.getAll('papers') as unknown as File[];
  const materialFiles = form.getAll('materials') as unknown as File[];
  const model = form.get('modelPaper') as unknown as File | null;
  const overridesRaw = form.get('overrides') as string | null;
  const parsed = overridesRaw ? OverridesSchema.safeParse(JSON.parse(overridesRaw)) : { success: true, data: {} as Record<string,string> };
  if (!parsed.success) return new Response('Invalid overrides', { status: 400 });
  const overrideMap: Record<string, string> = parsed.data;

  const toBuffer = async (f: File) => Buffer.from(await f.arrayBuffer());

  // read PDFs in parallel
  const [paperBufs, materialBufs, modelBuf] = await Promise.all([
    Promise.all((paperFiles || []).map(toBuffer)),
    Promise.all((materialFiles || []).map(toBuffer)),
    model ? toBuffer(model) : Promise.resolve<Buffer | null>(null),
  ]);

  const [paperTexts, materialTexts, modelText] = await Promise.all([
    Promise.all(paperBufs.map(extractPdfText)),
    Promise.all(materialBufs.map(extractPdfText)),
    modelBuf ? extractPdfText(modelBuf) : Promise.resolve<string | undefined>(undefined),
  ]);

  const docs = [
    ...(paperTexts.map((text, i) => ({ name: paperFiles[i]?.name || `paper-${i+1}.pdf`, text, kind: 'paper' as const }))),
    ...(materialTexts.map((text, i) => ({ name: materialFiles[i]?.name || `material-${i+1}.pdf`, text, kind: 'material' as const }))),
  ].map(d => ({
    ...d,
    overrideSubject: Object.entries(overrideMap || {}).find(([k]) => (d.name || '').toLowerCase().includes(k.toLowerCase()))?.[1]
  }));

  const out = runAnalysis(docs, modelText);

  // map to client response shape
  const resp = {
    summary: out.summary,
    subjects: out.subjects.map(s => ({
      subject: s.subject,
      group: s.group,
      type: s.type,
      modules: s.modules.map(m => ({
        moduleName: m.moduleName,
        topics: m.topics.map((t: any) => ({
          name: t.topic,
          weight: t.count,
          abcClass: t.abcClass,
          sureShot: t.sureShot,
          matchedModel: t.matchedModel || false,
        }))
      }))
    }))
  };

  return Response.json(resp);
}
