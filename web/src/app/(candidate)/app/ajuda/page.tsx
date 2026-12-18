export default function AjudaPage() {
  return (
    <div className="flex flex-col gap-gutter-lg">
      <h2 className="font-headline text-headline-md text-navy-900">Ajuda</h2>
      <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Central de ajuda em construção. Enquanto isso, consulte a documentação em{" "}
          <a href="/docs" className="text-bridge-700 underline">/docs</a> ou entre em contato pelo e-mail{" "}
          <a href="mailto:suporte@hirebridge.com.br" className="text-bridge-700 underline">suporte@hirebridge.com.br</a>.
        </p>
      </section>
    </div>
  );
}