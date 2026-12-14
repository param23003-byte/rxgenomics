import type { Metadata } from "next";
import { BookOpen, Pill } from "lucide-react";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { DrugLibrary } from "@/components/dashboard/drug-library";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { kb } from "@/lib/engine/kb";

export const metadata: Metadata = {
  title: "Medication Lookup | RxGenomics",
  description: "Search CPIC Level A medications by drug name and review linked pharmacogenes, recommendations, and guideline sources.",
};

export default function DrugLibraryPage() {
  const drugs = Object.values(kb.drugs)
    .map((drug) => ({
      name: drug.name,
      genes: drug.genes,
      guidelines: drug.guidelines,
      recommendations: kb.recommendations
        .filter((recommendation) => recommendation.drug === drug.name)
        .map((recommendation) => ({
          id: recommendation.id,
          population: recommendation.population,
          lookup: recommendation.lookup,
          recommendation: recommendation.recommendation,
          classification: recommendation.classification,
          implications: recommendation.implications,
          comments: recommendation.comments,
          alternateDrugAvailable: recommendation.alternateDrugAvailable,
          guidelineId: recommendation.guidelineId,
        })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border bg-card px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block"><BreadcrumbLink href="/interactions">Dashboard</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem><BreadcrumbPage>Medication lookup</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>
        <div className="bg-amber-500/10 px-4 py-1.5 text-center text-xs font-medium text-amber-700 dark:text-amber-400">Research prototype for a usability study. Not for clinical use.</div>
        <main className="flex-1 overflow-auto bg-background">
          <div className="container max-w-7xl px-4 py-8 md:px-6 lg:px-8">
            <div className="mb-8 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm font-medium text-primary"><Pill className="size-4" aria-hidden="true" /> Medication-first reference</div>
              <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground">Medication lookup</h1>
              <p className="max-w-2xl leading-6 text-muted-foreground">Find a medication to see which pharmacogenes CPIC uses, the recommendation records in this reference set, and the source guideline for verification.</p>
            </div>
            <DrugLibrary drugs={drugs} />
            <p className="mt-6 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><BookOpen className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> Recommendations and links are presented from the bundled reference data. Confirm the current guideline and the patient&apos;s full clinical context before making care decisions.</p>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
