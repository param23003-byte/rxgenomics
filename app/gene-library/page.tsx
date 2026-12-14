import type { Metadata } from "next";
import { BookOpen, Info } from "lucide-react";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { GeneLibrary } from "@/components/dashboard/gene-library";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { drugCatalog } from "@/lib/engine/catalog";
import { GENE_REGISTRY } from "@/lib/pharmacogenomics";

export const metadata: Metadata = {
  title: "Gene Library | RxGenomics",
  description: "Explore CPIC pharmacogene alleles, phenotype interpretations, and associated medications.",
};

export default function GeneLibraryPage() {
  const drugs = drugCatalog();
  const genes = Object.values(GENE_REGISTRY).map((gene) => ({
    symbol: gene.gene,
    drugs: drugs.filter((drug) => drug.genes.includes(gene.gene)).map((drug) => drug.name),
    alleles: gene.commonAlleles.map((allele) => ({ name: allele.name, function: allele.function, activityValue: allele.activityValue })),
    phenotypes: Object.values(gene.phenotypes).map((phenotype) => ({ name: phenotype.name, meaning: phenotype.clinicalMeaning, description: phenotype.description })),
  })).sort((a, b) => a.symbol.localeCompare(b.symbol));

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
              <BreadcrumbItem><BreadcrumbPage>Gene library</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>
        <div className="bg-amber-500/10 px-4 py-1.5 text-center text-xs font-medium text-amber-700 dark:text-amber-400">Research prototype for a usability study. Not for clinical use.</div>
        <main className="flex-1 overflow-auto bg-background">
          <div className="container max-w-7xl px-4 py-8 md:px-6 lg:px-8">
            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <div className="mb-3 flex items-center gap-2 text-sm font-medium text-primary"><BookOpen className="size-4" aria-hidden="true" /> Reference library</div>
                <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground">Pharmacogene library</h1>
                <p className="mt-2 max-w-2xl leading-6 text-muted-foreground">Browse genes in the current CPIC Level A reference set, with recognized alleles, phenotype interpretations, and linked medications.</p>
              </div>
              <Badge variant="outline" className="w-fit gap-2 px-3 py-1.5"><Info className="size-3.5" aria-hidden="true" /> Guideline reference</Badge>
            </div>
            <GeneLibrary genes={genes} />
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
