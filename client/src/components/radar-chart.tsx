import {
  RadarChart as RechartsRadar,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
} from "recharts";
import type { DomainScore } from "@/lib/report";

interface GovernanceRadarProps {
  scores: DomainScore[];
  indicative?: boolean;
}

export function GovernanceRadar({ scores, indicative = false }: GovernanceRadarProps) {
  const data = scores.map((s) => ({
    domain: s.domain,
    value: s.score,
    fullMark: s.max,
  }));

  return (
    <div className="w-full" data-testid="radar-chart">
      <ResponsiveContainer width="100%" height={320}>
        <RechartsRadar cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="hsl(220 13% 91%)" />
          <PolarAngleAxis
            dataKey="domain"
            tick={{ fill: "hsl(215 10% 50%)", fontSize: 11, fontFamily: "var(--font-body)" }}
            tickLine={false}
          />
          <Radar
            name="Governance"
            dataKey="value"
            stroke="hsl(195 65% 35%)"
            fill="hsl(195 65% 35%)"
            fillOpacity={0.15}
            strokeWidth={2}
          />
        </RechartsRadar>
      </ResponsiveContainer>
      {indicative && (
        <p className="text-center text-[10px] text-muted-foreground/50 uppercase tracking-widest mt-1" data-testid="text-radar-indicative">
          Indicative assessment based on diagnostic conversation
        </p>
      )}
    </div>
  );
}
