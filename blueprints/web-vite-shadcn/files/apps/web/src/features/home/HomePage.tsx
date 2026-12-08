/** Reference page created by the bootstrap. Replace it with the first feature. */
export function HomePage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold text-ink">{"{{PROJECT_NAME}}"}</h1>
      <p className="text-text-secondary">
        Il progetto è pronto. Scrivi la specifica della prima funzionalità in <code className="font-mono">docs/features</code>.
      </p>
    </main>
  );
}
