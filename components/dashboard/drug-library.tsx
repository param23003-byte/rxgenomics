"use client";

import { useMemo, useState } from "react";
import { BookOpen, ChevronRight, ExternalLink, Pill, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Guideline = { name: string; url: string };
type RecommendationView = {
  id: string;
  population: string;
  lookup: Record<string, string>;
  recommendation: string;
  classification: string;
  implications: Record<string, string>;
  comments: string;
  alternateDrugAvailable: boolean;
  guidelineId: string;
};
type DrugRecord = {
  name: string;
  genes: string[];
  guidelines: Guideline[];
  recommendations: RecommendationView[];
};

export function DrugLibrary({ drugs }: { drugs: DrugRecord[] }) {
  const [query, setQuery] = useState("");
  const [selectedDrugName, setSelectedDrugName] = useState(drugs[0]?.name ?? "");
  const filteredDrugs = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return drugs;
    return drugs.filter((drug) =>
      [drug.name, ...drug.genes, ...drug.guidelines.map((guideline) => guideline.name)]
        .some((value) => value.toLocaleLowerCase().includes(term)),
    );
  }, [drugs, query]);
  const selectedDrug = drugs.find((drug) => drug.name === selectedDrugName) ?? filteredDrugs[0];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(16rem,0.72fr)_minmax(0,1.6fr)]">
      <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card" aria-label="Medication directory">
        <div className="border-b border-border p-4">
          <label htmlFor="drug-search" className="sr-only">Search medications, genes, or guidelines</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="drug-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search medication, gene, guideline…" className="pl-9" />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{filteredDrugs.length} of {drugs.length} medications</p>
        </div>
        <ul className="max-h-[38rem] overflow-y-auto p-2" aria-label="Medications">
          {filteredDrugs.map((drug) => (
            <li key={drug.name}>
              <button
                type="button"
                onClick={() => setSelectedDrugName(drug.name)}
                aria-current={selectedDrug?.name === drug.name ? "true" : undefined}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selectedDrug?.name === drug.name && "bg-accent text-accent-foreground",
                )}
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="truncate text-sm font-semibold">{drug.name}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">{drug.genes.join(" · ")}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
          {filteredDrugs.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">No medications match that search.</li>}
        </ul>
      </section>

      {selectedDrug ? (
        <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card" aria-labelledby="drug-detail-title">
          <div className="border-b border-border p-5 md:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Pill className="size-5" aria-hidden="true" /></div>
                <div>
                  <p className="mb-1 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground"><BookOpen className="size-3.5" aria-hidden="true" /> Medication reference</p>
                  <h2 id="drug-detail-title" className="text-2xl font-semibold tracking-tight">{selectedDrug.name}</h2>
                </div>
              </div>
              <Badge variant="secondary">CPIC Level A</Badge>
            </div>
            <div className="mt-5 flex flex-col gap-2">
              <h3 className="text-sm font-semibold">Associated pharmacogenes</h3>
              <div className="flex flex-wrap gap-2">
                {selectedDrug.genes.map((gene) => <Badge key={gene} variant="outline" className="font-mono font-normal">{gene}</Badge>)}
              </div>
            </div>
          </div>

          <div className="border-b border-border bg-muted/30 p-5 md:px-7">
            <div className="mb-3 flex items-center gap-2">
              <BookOpen className="size-4 text-primary" aria-hidden="true" />
              <h3 className="text-sm font-semibold">Supporting guideline sources</h3>
            </div>
            {selectedDrug.guidelines.length ? (
              <ul className="flex flex-col gap-2">
                {selectedDrug.guidelines.map((guideline) => (
                  <li key={`${guideline.name}-${guideline.url}`}>
                    <a href={guideline.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span>{guideline.name}</span><ExternalLink className="size-3.5 shrink-0" aria-label="Opens in a new tab" />
                    </a>
                    <p className="mt-1 break-all text-xs text-muted-foreground">{guideline.url}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">No guideline source is linked in the current reference data.</p>}
          </div>

          <div className="p-5 md:p-7">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold">Recommendation records</h3>
                <p className="mt-1 text-sm text-muted-foreground">Reference recommendations grouped by population and phenotype criteria.</p>
              </div>
              <Badge variant="outline">{selectedDrug.recommendations.length} records</Badge>
            </div>
            {selectedDrug.recommendations.length ? (
              <ul className="flex max-h-[40rem] flex-col gap-3 overflow-y-auto pr-1">
                {selectedDrug.recommendations.map((record) => (
                  <li key={record.id} className="rounded-lg border border-border bg-background p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{record.population}</Badge>
                      <Badge variant="outline">{record.classification || "Recommendation"}</Badge>
                      {record.alternateDrugAvailable && <Badge variant="outline">Alternative available</Badge>}
                    </div>
                    <div className="mt-3 flex flex-col gap-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Applies when</p>
                      {Object.entries(record.lookup).map(([gene, phenotype]) => (
                        <p key={gene} className="text-sm"><span className="font-mono font-semibold">{gene}</span><span className="text-muted-foreground"> · </span>{phenotype}</p>
                      ))}
                    </div>
                    <p className="mt-3 whitespace-pre-line text-sm leading-6 text-foreground">{record.recommendation}</p>
                    {Object.keys(record.implications).length > 0 && (
                      <details className="mt-3 border-t border-border pt-3">
                        <summary className="cursor-pointer text-sm font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Clinical implications</summary>
                        <dl className="mt-3 flex flex-col gap-3">
                          {Object.entries(record.implications).map(([gene, implication]) => (
                            <div key={gene}>
                              <dt className="font-mono text-xs font-semibold">{gene}</dt>
                              <dd className="mt-1 whitespace-pre-line text-sm leading-6 text-muted-foreground">{implication}</dd>
                            </div>
                          ))}
                        </dl>
                      </details>
                    )}
                    {record.comments && <p className="mt-3 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">{record.comments}</p>}
                  </li>
                ))}
              </ul>
            ) : <p className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">No recommendation records are available for this medication in the current reference set.</p>}
          </div>
        </section>
      ) : (
        <section className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">Choose a medication to review its linked genes, recommendations, and guideline sources.</section>
      )}
    </div>
  );
}
