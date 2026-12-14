"use client";

import { useMemo, useState } from "react";
import { BookOpen, ChevronRight, Dna, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type GeneRecord = {
  symbol: string;
  drugs: string[];
  alleles: { name: string; function: string | null; activityValue: string | null }[];
  phenotypes: { name: string; meaning: string; description: string }[];
};

export function GeneLibrary({ genes }: { genes: GeneRecord[] }) {
  const [query, setQuery] = useState("");
  const [selectedSymbol, setSelectedSymbol] = useState(genes[0]?.symbol ?? "");
  const selected = genes.find((gene) => gene.symbol === selectedSymbol) ?? genes[0];
  const filteredGenes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return genes;
    return genes.filter((gene) =>
      [gene.symbol, ...gene.drugs, ...gene.alleles.map((allele) => allele.name), ...gene.phenotypes.map((phenotype) => phenotype.name)]
        .some((value) => value.toLowerCase().includes(normalizedQuery)),
    );
  }, [genes, query]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(16rem,0.75fr)_minmax(0,1.5fr)]">
      <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card" aria-label="Gene directory">
        <div className="border-b border-border p-4">
          <label htmlFor="gene-search" className="sr-only">Search genes, phenotypes, alleles, or drugs</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="gene-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search genes, drugs, alleles…" className="pl-9" />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{filteredGenes.length} of {genes.length} CPIC pharmacogenes</p>
        </div>
        <ul className="max-h-[34rem] overflow-y-auto p-2" aria-label="Pharmacogenes">
          {filteredGenes.map((gene) => (
            <li key={gene.symbol}>
              <button
                type="button"
                onClick={() => setSelectedSymbol(gene.symbol)}
                aria-current={selected?.symbol === gene.symbol ? "true" : undefined}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected?.symbol === gene.symbol && "bg-accent text-accent-foreground",
                )}
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-mono text-sm font-semibold">{gene.symbol}</span>
                  <span className="truncate text-xs text-muted-foreground">{gene.drugs.length ? gene.drugs.slice(0, 2).join(", ") : "No linked drug rows"}{gene.drugs.length > 2 ? ` +${gene.drugs.length - 2}` : ""}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
          {filteredGenes.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">No matching genes or terms.</li>}
        </ul>
      </section>

      {selected ? (
        <section className="min-w-0 rounded-xl border border-border bg-card" aria-labelledby="gene-detail-title">
          <div className="border-b border-border p-5 md:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Dna className="size-5" aria-hidden="true" /></div>
                <div>
                  <p className="mb-1 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground"><BookOpen className="size-3.5" aria-hidden="true" /> Gene reference</p>
                  <h2 id="gene-detail-title" className="font-mono text-2xl font-semibold tracking-tight">{selected.symbol}</h2>
                </div>
              </div>
              <Badge variant="secondary">CPIC Level A</Badge>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <Stat label="Reportable alleles" value={selected.alleles.length} />
              <Stat label="Phenotype results" value={selected.phenotypes.length} />
              <Stat label="Linked drugs" value={selected.drugs.length} />
            </div>
          </div>

          <div className="grid gap-7 p-5 md:p-7 xl:grid-cols-2">
            <div>
              <div className="mb-3 flex items-end justify-between gap-3">
                <h3 className="text-sm font-semibold">CPIC phenotypes</h3>
                <span className="text-xs text-muted-foreground">Interpretation from reference</span>
              </div>
              <ul className="flex flex-col gap-3">
                {selected.phenotypes.map((phenotype) => (
                  <li key={phenotype.name} className="rounded-lg border border-border bg-background p-3">
                    <p className="text-sm font-medium">{phenotype.name}</p>
                    {phenotype.meaning && <p className="mt-1 text-sm leading-6 text-muted-foreground">{phenotype.meaning}</p>}
                    {phenotype.description && <p className="mt-2 border-t border-border pt-2 text-xs leading-5 text-muted-foreground">{phenotype.description}</p>}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-7">
              <div>
                <h3 className="mb-3 text-sm font-semibold">Allele reference</h3>
                <ul className="flex flex-col gap-2">
                  {selected.alleles.map((allele) => (
                    <li key={allele.name} className="flex items-start justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
                      <span className="font-mono text-sm font-medium">{allele.name}</span>
                      <span className="text-right text-xs leading-5 text-muted-foreground">{allele.function ?? "Function not assigned"}{allele.activityValue ? ` · Activity ${allele.activityValue}` : ""}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-3 text-sm font-semibold">Associated medications</h3>
                {selected.drugs.length ? (
                  <div className="flex flex-wrap gap-2">{selected.drugs.map((drug) => <Badge key={drug} variant="outline" className="font-normal">{drug}</Badge>)}</div>
                ) : <p className="text-sm text-muted-foreground">No linked medication recommendation rows in the current reference set.</p>}
              </div>
            </div>
          </div>
          <p className="border-t border-border px-5 py-3 text-xs leading-5 text-muted-foreground md:px-7">Reference information supports research and education. Confirm recommendations against the current guideline and the patient&apos;s full clinical context.</p>
        </section>
      ) : (
        <section className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">Select a gene to see its reference details.</section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <div className="rounded-lg bg-muted/60 px-3 py-3"><p className="text-2xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div>;
}
