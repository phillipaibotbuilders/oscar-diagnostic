import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
} from "recharts";
import type { DomainScore } from "@/lib/report";

export type RadarPhase = "muted" | "sector" | "full";

interface GuidedRadarProps {
  scores: DomainScore[];
  phase: RadarPhase;
  activeSectorIndex?: number;
  indicative?: boolean;
}

const LABEL_MAP: Record<string, string> = {
  "Executive Accountability": "Executive\nAccountability",
  "Decision Accountability": "Decision\nAccountability",
  "Governance Framework": "Governance\nFramework",
  "Operational Control": "Operational\nControl",
  "Governance Discipline": "Gov.\nDiscipline",
  "Shadow AI Activity": "Shadow AI\nActivity",
  "Data Exposure Risk": "Data Exposure\nRisk",
};

const TEAL = "hsl(195 65% 35%)";
const GRID = "hsl(220 13% 88%)";
const LABEL_COLOR = "hsl(215 10% 50%)";

function renderDot(activeSectorIndex: number, phase: RadarPhase) {
  return (props: any) => {
    const { cx, cy, index } = props;
    if (phase === "full") {
      return (
        <circle
          key={`dot-full-${index}`}
          cx={cx}
          cy={cy}
          r={3.5}
          fill={TEAL}
          fillOpacity={0.9}
          stroke="white"
          strokeWidth={1}
        />
      );
    }
    if (phase === "sector" && index === activeSectorIndex) {
      return (
        <circle
          key={`dot-hl-${index}`}
          cx={cx}
          cy={cy}
          r={5.5}
          fill={TEAL}
          fillOpacity={1}
          stroke="white"
          strokeWidth={2}
        />
      );
    }
    return <circle key={`dot-none-${index}`} r={0} fill="none" />;
  };
}

export function GuidedRadar({
  scores,
  phase,
  activeSectorIndex = -1,
  indicative = false,
}: GuidedRadarProps) {
  const data = scores.map((s, i) => ({
    domain: LABEL_MAP[s.domain] || s.domain,
    value: s.score,
    highlight:
      phase === "sector" && i === activeSectorIndex ? s.score : 0,
    fullMark: s.max,
  }));

  const bgOpacity = phase === "muted" ? 0.05 : 0.08;
  const bgStrokeOpacity = phase === "muted" ? 0.18 : 0.22;

  return (
    <div className="w-full" data-testid="guided-radar">
      <ResponsiveContainer width="100%" height={340}>
        <RadarChart cx="50%" cy="50%" outerRadius="68%" data={data}>
          <PolarGrid stroke={GRID} />
          <PolarAngleAxis
            dataKey="domain"
            tick={{ fill: LABEL_COLOR, fontSize: 9.5, fontFamily: "var(--font-body)" }}
            tickLine={false}
          />

          {(phase === "muted" || phase === "sector") && (
            <Radar
              name="background"
              dataKey="value"
              stroke={TEAL}
              fill={TEAL}
              fillOpacity={bgOpacity}
              strokeOpacity={bgStrokeOpacity}
              strokeWidth={1.5}
              strokeDasharray={phase === "muted" ? "4 2" : undefined}
              dot={false as any}
            />
          )}

          {phase === "sector" && (
            <Radar
              name="highlight"
              dataKey="highlight"
              stroke={TEAL}
              fill={TEAL}
              fillOpacity={0.42}
              strokeOpacity={1}
              strokeWidth={2.5}
              dot={renderDot(activeSectorIndex, "sector") as any}
            />
          )}

          {phase === "full" && (
            <Radar
              name="full"
              dataKey="value"
              stroke={TEAL}
              fill={TEAL}
              fillOpacity={0.20}
              strokeOpacity={1}
              strokeWidth={2}
              dot={renderDot(activeSectorIndex, "full") as any}
            />
          )}
        </RadarChart>
      </ResponsiveContainer>

      {indicative && (
        <p
          className="text-center text-[9px] text-muted-foreground/40 uppercase tracking-widest mt-1"
          data-testid="text-radar-indicative"
        >
          Indicative — scores confirmed when runtime data is available
        </p>
      )}
    </div>
  );
}
