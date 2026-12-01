import { Footer } from "#/components/footer.tsx";
import { Navigation } from "#/components/navigation.tsx";
import { AboutPage } from "#/features/about/about-page.tsx";
import { ComparePage } from "#/features/compare/compare-page.tsx";
import { DistributionPage } from "#/features/distribution/distribution-page.tsx";
import { NotFoundPage } from "#/features/not-found/not-found-page.tsx";
import { TrendPage } from "#/features/trend/trend-page.tsx";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Outlet,
  Route,
  RouterProvider,
} from "react-router-dom";
import { SWRConfig } from "swr";

const swrConfig = { refreshInterval: 300_000 };

const AppLayout = () => (
  <SWRConfig value={swrConfig}>
    <section
      className="grid min-h-screen bg-gray-900 text-gray-300 antialiased"
      style={{ gridTemplateRows: "auto 1fr auto" }}
    >
      <Navigation />
      <Outlet />
      <Footer />
    </section>
  </SWRConfig>
);

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AppLayout />}>
      <Route path="/" element={<TrendPage />} />
      <Route path="/distribution" element={<DistributionPage />} />
      <Route path="/compare" element={<ComparePage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>,
  ),
);

const App = () => <RouterProvider router={router} />;

export default App;
