import { LandscapeShell } from "#/components/landscape-lock.tsx";
import { TradingChart } from "#/components/trading-chart.tsx";

const Page = () => (
  <main className="h-dvh w-full overflow-hidden">
    <LandscapeShell>
      <TradingChart />
    </LandscapeShell>
  </main>
);

export default Page;
