"use client";

import { RefreshCw } from "lucide-react";
import useSWR from "swr";

import CapitalTreemap from "@/components/CapitalTreemap";
import SemiconductorSignalPanel from "@/components/SemiconductorSignal";
import type { CapitalFlowPayload } from "@/lib/types";
import { formatUsd } from "@/lib/utils";

const base =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_BASE_PATH != null
    ? process.env.NEXT_PUBLIC_BASE_PATH
    : "";

const DATA_URL = `${base}/data/capital-flow.json`;

async function fetcher(url: string): Promise<CapitalFlowPayload> {
  const res = await fetch(`${url}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`시세 데이터 HTTP ${res.status}`);
  return res.json();
}

export default function HomePage() {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    DATA_URL,
    fetcher,
    {
      refreshInterval: 60_000,
      revalidateOnFocus: true,
      dedupingInterval: 15_000,
    }
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-terminal-muted">
            안전자산 · 암호화폐 · 섹터 ETF 달러 거래량 비중 (100% 정규화). 반도체 SMH
            타이밍 참고용.
          </p>
          {data && (
            <p className="mt-1 font-mono text-[11px] text-terminal-muted/80">
              source {data.source} · total $V {formatUsd(data.totalDollarVolume)} ·{" "}
              {new Date(data.fetchedAt).toLocaleString("ko-KR")}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => mutate()}
          disabled={isValidating}
          className="inline-flex items-center gap-1.5 rounded-md border border-terminal-border bg-terminal-panel px-3 py-1.5 text-xs font-medium text-terminal-text disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isValidating ? "animate-spin" : ""}`}
          />
          새로고침
        </button>
      </div>

      {error && (
        <p className="rounded-lg border border-amber-700/50 bg-amber-950/40 px-4 py-3 text-sm text-amber-100">
          데이터를 불러오지 못했습니다. 배포 bake 후 다시 시도해 주세요. (
          {error.message})
        </p>
      )}

      {isLoading && !data && (
        <p className="text-center text-sm text-terminal-muted">자본 흐름 불러오는 중…</p>
      )}

      {data && (
        <>
          <SemiconductorSignalPanel signal={data.signal} />
          <CapitalTreemap assets={data.assets} />
          <AssetTable assets={data.assets} />
        </>
      )}

      <footer className="border-t border-terminal-border pt-4 text-center text-[11px] text-terminal-muted">
        Zero-key · yahoo-finance2 + CoinGecko bake · API 키 불필요 · 참고용이며
        투자 조언이 아닙니다
      </footer>

      <section
        className="space-y-4 rounded-xl border border-terminal-border bg-terminal-panel p-4 text-sm leading-relaxed text-terminal-muted sm:p-6"
        aria-labelledby="capital-flow-guide-title"
      >
        <div>
          <h2 id="capital-flow-guide-title" className="text-lg font-semibold text-terminal-text">
            이 화면 읽는 법
          </h2>
          <p className="mt-2">
            채권·금·달러·암호화폐·섹터 ETF 등 여러 자산의 달러 거래대금(Dollar Volume)을
            모두 더한 뒤, 각 자산이 차지하는 비중을 100%로 정규화해 보여 주는 글로벌 자본 흐름
            참고 대시보드입니다. 데이터는 Yahoo Finance(yahoo-finance2/yahoo-chart)와
            CoinGecko에서 받아 빌드할 때 정적 JSON으로 정리해 두며, 별도 API 키는 필요 없습니다.
            화면은 1분마다 자동으로 다시 읽고, 상단의 ‘새로고침’ 버튼으로 즉시 갱신할 수 있습니다.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-terminal-border bg-black/20 p-3">
            <h3 className="font-semibold text-terminal-text">1. 반도체 타이밍 신호</h3>
            <p className="mt-1 text-xs leading-relaxed">
              SMH(반도체 ETF)가 전체 거래대금에서 차지하는 비중, 24시간 추정 순방향 자금,
              다른 위험자산 대비 상대 거래량을 한 카드에 묶어 보여 줍니다.
            </p>
          </div>
          <div className="rounded-lg border border-terminal-border bg-black/20 p-3">
            <h3 className="font-semibold text-terminal-text">2. 트리맵</h3>
            <p className="mt-1 text-xs leading-relaxed">
              칸의 넓이는 달러 거래대금(자금의 크기), 칸의 색은 24시간 변동률입니다.
              붉은 계열은 상승, 푸른 계열은 하락, 회색은 보합을 뜻합니다.
            </p>
          </div>
          <div className="rounded-lg border border-terminal-border bg-black/20 p-3">
            <h3 className="font-semibold text-terminal-text">3. 자산 표</h3>
            <p className="mt-1 text-xs leading-relaxed">
              자산별 가격, 달러 거래대금, 전체에서 차지하는 비중(Weight), 24시간 변동률을
              숫자로 확인할 수 있습니다. 표에서 SMH 행은 강조되어 있습니다.
            </p>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-terminal-text">용어 해설</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed">
            <li>
              <strong className="text-terminal-text">Dollar Volume(달러 거래대금)</strong> — 가격 × 거래량으로
              계산한 그날의 거래 금액입니다. 자금이 어디로 몰리는지 비교하는 기본 단위로 씁니다.
            </li>
            <li>
              <strong className="text-terminal-text">Weight(비중)</strong> — 전체 자산의 달러 거래대금 합계
              대비 해당 자산의 비율입니다. 모든 비중을 더하면 100%가 됩니다.
            </li>
            <li>
              <strong className="text-terminal-text">24h(변동률)</strong> — 직전 대비 24시간 가격 변화율입니다.
              신호 계산에서는 자산별 상승·하락 방향과 상대 강도를 재는 데 씁니다.
            </li>
            <li>
              <strong className="text-terminal-text">Net Flow Est.(추정 순자금)</strong> — 달러 거래대금에 24시간
              변동률을 곱해 추정한 값으로, 양수면 유입·음수면 유출로 해석합니다.
            </li>
            <li>
              <strong className="text-terminal-text">Relative Volume(상대 거래량)</strong> — SMH의 달러
              거래대금을 다른 위험자산들의 평균과 비교한 배수입니다. 1보다 크면 평소보다 SMH에
              거래가 집중된다는 뜻으로 봅니다.
            </li>
            <li>
              <strong className="text-terminal-text">Δ proxy</strong> — SMH의 24시간 변동률에서 다른 섹터·안전자산의
              평균 변동률을 뺀 값으로, SMH가 시장 대비 얼마나 강한지를 보여 줍니다.
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-terminal-text">자산 구성</h3>
          <p className="mt-1 text-xs leading-relaxed">
            암호화폐(BTC+ETH), 미국 장기국채(TLT), 금(GLD), 반도체(SMH), 헬스케어(XLV), 금융(XLF),
            AI·로보틱스(BOTZ), 자동차(CARZ)를 담습니다. 안전자산(TLT·GLD), 위험자산(암호화폐·섹터 ETF)
            등으로 나누어 ‘위험자산 전반이 오르는지’와 ‘그 안에서 반도체가 상대적으로 강한지’를
            함께 봅니다.
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-terminal-text">신호 읽는 법</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed">
            <li>
              <strong className="text-rose-400">STRONG BUY / ACCUMULATION</strong> — 위험자산 전체 모멘텀이
              유지되는 가운데 SMH의 상대 강도가 섹터·안전자산보다 높고 SMH 변동률도 플러스인 구간입니다.
            </li>
            <li>
              <strong className="text-terminal-muted">NEUTRAL / CONSOLIDATION</strong> — 반도체와 다른
              자산 사이의 자금 흐름이 균형을 이루는 구간입니다. 추세를 확인한 뒤 분할 대응하라고
              안내합니다.
            </li>
            <li>
              <strong className="text-blue-400">OUTFLOW WARNING</strong> — SMH 모멘텀이 약하고 헬스케어·금·금융
              등 다른 자산보다 상대 약세일 때 표시됩니다. 반도체에서 자금이 이탈하는 구간일 수 있습니다.
            </li>
          </ul>
        </div>

        <div className="rounded-lg border border-amber-700/50 bg-amber-950/30 px-4 py-3 text-xs text-amber-100">
          <strong>참고용 안내</strong> — 이 대시보드는 거래대금과 가격 변동률로 계산한 단순한 프록시 지표이며,
          기관의 실제 자금 흐름을 직접 측정한 것이 아닙니다. 데이터가 지연되거나 비어 있을 수 있고,
          특정 종목·ETF의 매매를 권유하는 투자 자문도 아닙니다. 투자 판단과 결과의 책임은
          투자자 본인에게 있습니다.
        </div>
      </section>
    </div>
  );
}

function AssetTable({ assets }: { assets: CapitalFlowPayload["assets"] }) {
  return (
    <section className="overflow-x-auto rounded-xl border border-terminal-border bg-terminal-panel">
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead className="border-b border-terminal-border font-mono text-[10px] uppercase tracking-wider text-terminal-muted">
          <tr>
            <th className="px-3 py-2">Asset</th>
            <th className="px-3 py-2">Price</th>
            <th className="px-3 py-2">Dollar Vol</th>
            <th className="px-3 py-2">Weight</th>
            <th className="px-3 py-2">24h</th>
          </tr>
        </thead>
        <tbody>
          {assets.map((a) => (
            <tr
              key={a.id}
              className="border-b border-terminal-border/60 font-mono last:border-0"
            >
              <td className="px-3 py-2">
                <span
                  className={
                    a.symbol === "SMH"
                      ? "font-semibold text-terminal-accent"
                      : "text-terminal-text"
                  }
                >
                  {a.nameKo}
                </span>
              </td>
              <td className="px-3 py-2 text-terminal-muted">
                {formatUsd(a.price, false)}
              </td>
              <td className="px-3 py-2">{formatUsd(a.dollarVolume)}</td>
              <td className="px-3 py-2">{a.weight.toFixed(2)}%</td>
              <td
                className={
                  a.change24h >= 0
                    ? "px-3 py-2 text-rose-400"
                    : "px-3 py-2 text-blue-400"
                }
              >
                {a.change24h >= 0 ? "+" : ""}
                {a.change24h.toFixed(2)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
