export function ConfigMissing({ missing }: { missing: string[] }) {
  return (
    <main className="mx-auto max-w-lg p-6">
      <div className="card space-y-3">
        <h1 className="text-2xl font-black">Falta configurar Supabase</h1>
        <p>Creá un archivo <code>.env</code> en la raíz del proyecto con:</p>
        <ul className="list-disc pl-6 font-mono">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
        <p>Los valores están en Supabase → Project Settings → API. Después reiniciá <code>npm run dev</code>.</p>
      </div>
    </main>
  );
}
