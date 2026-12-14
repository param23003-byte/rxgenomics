"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EVALUATOR_ROLES, rolePrefix, type EvaluatorRole } from "@/lib/study/evaluator";

/**
 * Entry point for both Phase II instruments. The evaluator code decides which
 * one opens, so an expert cannot land in the heuristic form by accident.
 */
export function EvaluatorEntry() {
  const router = useRouter();
  const [role, setRole] = useState<EvaluatorRole | "">("");
  const [code, setCode] = useState("");
  const [profession, setProfession] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chosen = EVALUATOR_ROLES.find((r) => r.value === role);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/review/evaluator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          profession: profession || null,
          experienceYears: experienceYears === "" ? null : Number(experienceYears),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      router.push(data.href);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Open your evaluation</CardTitle>
        <CardDescription>
          Use the code the facilitator gave you. No name or contact details are collected; written informed consent is
          held separately on paper.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="role">Which evaluation are you doing?</Label>
            <Select
              value={role}
              onValueChange={(value) => {
                setRole(value as EvaluatorRole);
                setCode(`${rolePrefix(value as EvaluatorRole)}-`);
              }}
            >
              <SelectTrigger id="role">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {EVALUATOR_ROLES.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {chosen && <p className="text-xs text-muted-foreground">{chosen.description}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="code">Evaluator code</Label>
            <Input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder={chosen ? `${chosen.prefix}-01` : "E-01 or H-01"}
              required
              autoComplete="off"
              disabled={!role}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="profession">
                {role === "heuristic_evaluator" ? "Usability / informatics background" : "Profession"}
              </Label>
              <Input
                id="profession"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                placeholder={
                  role === "heuristic_evaluator" ? "e.g. health informatics" : "e.g. clinical pharmacologist"
                }
                autoComplete="off"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="exp">Years of relevant experience</Label>
              <Input
                id="exp"
                type="number"
                min={0}
                max={60}
                step={0.5}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                placeholder="e.g. 5"
              />
            </div>
          </div>

          <Button type="submit" disabled={loading || !role || code.length < 3}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            Continue
          </Button>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </form>
      </CardContent>
    </Card>
  );
}
