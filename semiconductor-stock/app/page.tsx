"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import BuyScoreDashboard from "@/components/BuyScoreDashboard";
import MarketRegimeBanner from "@/components/MarketRegimeBanner";
import StockChart from "@/components/StockChart";
import {
  fetchStockBundleFast,
  fetchStockBundleLive,
} from "@/lib/stockBundle";
import type { StockApiResponse, StockSymbol } from "@/lib/types";
import { STOCK_META } from "@/lib/types";

const SYMBOLS: StockSymbol[] = ["005930.KS", "000660.KS"];
const REFRESH_MS = 2 * 60 * 1000;

export default function HomePage() {
  const [symbol, setSymbol] = useState<StockSymbol>("005930.KS");
  const [data, setData] = useState<StockApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const liveCacheRef = useRef<Partial<Record<StockSymbol, StockApiResponse>>>(
    {}
  );
  const loadGenRef = useRef(0);

  const load = useCallback(async (sym: StockSymbol, opts?: { silent?: boolean }) => {
    const silent = opts?.silent;
    const gen = ++loadGenRef.current;

    if (!silent) {
      setLoading(true);
      setError(null);
    } else {
      setRefreshing(true);
    }

    try {
      let bundle = await fetchStockBundleFast(sym);
      if (gen !== loadGenRef.current) return;

      if (!bundle) {
        bundle = await fetchStockBundleLive(sym, { retries: 1 });
      }
      if (gen !== loadGenRef.current) return;

      if (!bundle) {
        throw new Error("시세 데이터를 불러오지 못했습니다.");
      }

      liveCacheRef.current[sym] = bundle;
      setData(bundle);
      setError(null);
    } catch (e) {
      if (gen !== loadGenRef.current) return;
      const cached = liveCacheRef.current[sym];
      if (cached) {
        setData(cached);
        if (!silent) {
          setError("최신 갱신 실패 — 이전에 불러온 일봉을 표시합니다.");
        }
      } else if (!silent) {
        setData(null);
        setError(e instanceof Error ? e.message : "알 수 없는 오류");
      }
    } finally {
      if (gen === loadGenRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const prefetch = useCallback((sym: StockSymbol) => {
    fetchStockBundleFast(sym)
      .then((fast) => {
        if (fast) liveCacheRef.current[sym] = fast;
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setData(null);
    load(symbol);

    SYMBOLS.forEach((sym) => {
      if (sym !== symbol) prefetch(sym);
    });

    const timer = window.setInterval(function () {
      load(symbol, { silent: true });
    }, REFRESH_MS);

    function onVisible() {
      if (!document.hidden) {
        load(symbol, { silent: !!liveCacheRef.current[symbol] });
      }
    }

    function onPageShow(ev: PageTransitionEvent) {
      if (ev.persisted) {
        load(symbol);
      }
    }

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    window.addEventListener("pageshow", onPageShow);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [symbol, load, prefetch]);

  const lastDate = data?.candles[data.candles.length - 1]?.time;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {SYMBOLS.map((sym) => (
          <button
            key={sym}
            type="button"
            onClick={() => setSymbol(sym)}
            className={`rounded-lg border-2 px-4 py-2 text-sm font-semibold transition ${
              symbol === sym
                ? "border-ink bg-ink text-paper shadow-[2px_2px_0_#141414]"
                : "border-ink/25 bg-white hover:border-ink"
            }`}
          >
            {STOCK_META[sym].name}{" "}
            <span className="font-normal opacity-70">
              ({STOCK_META[sym].short})
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => load(symbol)}
          disabled={loading || refreshing}
          className="ml-auto rounded-lg border-2 border-accent px-3 py-2 text-sm font-medium text-accent disabled:opacity-50"
        >
          {loading || refreshing ? "불러오는 중…" : "새로고침"}
        </button>
      </div>

      {error && (
        <p className="rounded-lg border-2 border-amber-600 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}
        </p>
      )}

      {loading && !data && (
        <p className="text-center text-sm text-ink/50">차트 불러오는 중…</p>
      )}

      {data && (
        <>
          <MarketRegimeBanner
            analysis={data.analysis}
            stockName={data.name}
          />
          <StockChart
            candles={data.candles}
            title={`${data.name} (${STOCK_META[data.symbol].short})`}
            lastDate={lastDate}
            refreshing={refreshing}
          />
          <BuyScoreDashboard
            analysis={data.analysis}
            stockName={data.name}
          />
        </>
      )}

      <footer className="border-t border-ink/10 pt-4 text-center text-xs text-ink/45">
        Dual Mode A/B · PyKRX(KRX) 일봉 · 약 30분마다 서버 갱신 · 화면 2분마다 재조회
      </footer>

      <section
        className="space-y-4 rounded-2xl border-2 border-ink/20 bg-white/80 p-4 text-sm leading-relaxed text-ink/80 sm:p-6"
        aria-labelledby="semiconductor-guide-title"
      >
        <div>
          <h2 id="semiconductor-guide-title" className="text-xl font-bold text-ink">
            이 대시보드 읽는 법
          </h2>
          <p className="mt-2">
            삼성전자(005930)와 SK하이닉스(000660) 두 종목을 골라 최근 일봉 캔들 차트와 함께
            기술적 지표로 계산한 ‘매수 신뢰도’ 점수를 보여 주는 참고용 도구입니다. 한국거래소
            일봉 데이터(PyKRX)를 약 30분마다 서버에서 받아 두고, 화면은 2분마다 다시 조회하며
            ‘새로고침’ 버튼으로 즉시 갱신할 수 있습니다. 화면은 위에서부터 시장 국면 배너,
            가격 캔들 차트, 듀얼 모드 점수 카드 순서로 읽으면 됩니다.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-ink/15 bg-paper p-3">
            <h3 className="font-bold text-ink">1. 시장 국면</h3>
            <p className="mt-1 text-ink/70">
              60일 이동평균(SMA60)이 최근 10거래일 동안 얼마나 움직였는지를 보고 장세를 나눕니다.
              기울기가 +1.5%를 넘으면 대세 상승장(Mode B 추천), −1.5%보다 낮으면
              하락장(Mode A 추천), 그 사이는 횡보장(A·B 병행 관찰)으로 표시합니다.
            </p>
          </div>
          <div className="rounded-xl border border-ink/15 bg-paper p-3">
            <h3 className="font-bold text-ink">2. 캔들 차트</h3>
            <p className="mt-1 text-ink/70">
              일봉 하나가 하루의 시가·고가·저가·종가를 나타냅니다. 최신 일봉의 날짜와 시간은
              차트 아래에 표시되고, 장이 열려지 않은 날에는 직전 거래일 종가까지 그립니다.
            </p>
          </div>
          <div className="rounded-xl border border-ink/15 bg-paper p-3">
            <h3 className="font-bold text-ink">3. 듀얼 모드 점수</h3>
            <p className="mt-1 text-ink/70">
              Mode A(바닥 잡기·평균회귀)와 Mode B(추세 탑승·추세추종)의 조건을 각각 100점 만점으로
              채점합니다. 80점 이상은 ‘강력 매수’, 70점 이상은 ‘매수 권장’, 50점 이상은
              ‘분할 매수 검토’, 그 아래는 ‘관망’으로 표시됩니다.
            </p>
          </div>
        </div>

        <div>
          <h3 className="text-base font-bold text-ink">지표 용어 해설</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-ink/75">
            <li>
              <strong className="text-ink">RSI(14)</strong> — 최근 14거래일의 오름세와 내림세 비율로
              과열·침체를 0~100으로 나타냅니다. 보통 70 이상이면 과매수, 30 이하면 과매도로 봅니다.
              Mode A는 RSI 30 이하(과매도)를, Mode B는 RSI 65 이상(강한 매수세 유지)을 조건으로 씁니다.
            </li>
            <li>
              <strong className="text-ink">MACD</strong> — 단기(12일)와 장기(26일) 지수이동평균의 차이를
              계산한 MACD선과 그 신호선(Signal)을 비교합니다. MACD선이 신호선을 아래에서 위로
              뚫는 골든크로스가 나오면 Mode A에서 하락 모멘텀이 약해지는 신호로 20점을 줍니다.
            </li>
            <li>
              <strong className="text-ink">볼린저 밴드</strong> — 20일 이동평균 위아래로 표준편차 두 배만큼
              띄운 띠입니다. 종가가 하단 띠에 닿았거나 아래로 내려가면 Mode A의 ‘저점 부근’ 조건(30점),
              상단 띠를 뚫고 오르거나 밴드를 타고 상승하면 Mode B의 ‘추세 확대’ 조건(30점)이 됩니다.
            </li>
            <li>
              <strong className="text-ink">SMA 5·20·60</strong> — 5일·20일·60일 단순이동평균입니다. 짧은
              평균이 긴 평균을 위로 뚫으면 골든크로스(Mode A, 20점), 5일 &gt; 20일 &gt; 60일 순서로
              가지런히 놓이면 정배열(Mode B, 20점)으로 봅니다.
            </li>
            <li>
              <strong className="text-ink">거래량</strong> — 당일 거래량이 최근 20일 평균 거래량의 150%를
              넘으면 Mode B에서 ‘자금 유입이 붙은 상승 추세’로 보아 20점을 더합니다.
            </li>
            <li>
              <strong className="text-ink">권장 손절가</strong> — 두 모드 중 점수가 70점 이상(매수 권장
              이상)일 때만 표시됩니다. 종가에서 3% 아래와 최근 5거래일 최저가 중 더 높은 가격으로,
              계산식으로 정해 둔 참고선일 뿐입니다.
            </li>
          </ul>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-blue-600/60 bg-blue-50 p-3">
            <h3 className="font-bold text-ink">Mode A — 바닥 잡기 · 평균회귀형</h3>
            <p className="mt-1 text-ink/70">
              RSI 30 이하(30점), 볼린저 하단 이탈·근접(30점), MACD 시그널 상향 돌파(20점),
              SMA 5·20 골든크로스(20점). 가격이 통계적인 저점 부근까지 빠졌을 때 반등을 노리는
              방식이라 하락장에서 먼저 반응합니다.
            </p>
          </div>
          <div className="rounded-xl border border-orange-500/60 bg-orange-50 p-3">
            <h3 className="font-bold text-ink">Mode B — 추세 탑승 · 추세추종형</h3>
            <p className="mt-1 text-ink/70">
              RSI 65 이상(30점), 볼린저 상단 돌파·밴드워크(30점), 이동평균 정배열(20점),
              거래량 20일 평균 대비 150% 이상(20점). 이미 오르고 있는 흐름을 따라가는
              방식이라 상승장에서 잘 맞습니다.
            </p>
          </div>
        </div>

        <div>
          <h3 className="text-base font-bold text-ink">활용할 때 알아둘 점</h3>
          <p className="mt-1 text-ink/75">
            두 모드는 서로 반대되는 조건을 쓰기 때문에 같은 날에도 점수가 크게 다를 수 있습니다.
            장세 배너가 추천하는 모드를 우선 참고하되, 두 점수를 나란히 비교하고 조건이 몇 개나
            충족됐는지(각 항목의 +점수)까지 확인하는 것이 안전합니다. 점수는 과거 가격과 거래량만으로
            계산한 기계적 결과이며, 실적 발표·업황·뉴스 같은 정보는 반영하지 않습니다. 일봉 기준이라
            장중 가격 변동은 반영되지 않고, 데이터가 지연되거나 비어 있을 수 있습니다.
          </p>
        </div>

        <div className="rounded-xl border border-amber-600 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>투자 자문 아님 안내</strong> — 이 화면의 수치와 점수는 기술적 지표를 읽는 연습을 돕는
          참고용 정보일 뿐, 특정 종목의 매수·매도를 권유하거나 투자 자문을 제공하는 것이 아닙니다.
          투자 판단과 그 결과에 대한 책임은 투자자 본인에게 있으며, 실제 주문 전에는 증권사 화면에서
          시세를 다시 확인하세요.
        </div>
      </section>
    </div>
  );
}
