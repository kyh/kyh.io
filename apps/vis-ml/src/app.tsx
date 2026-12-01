import { createBrowserRouter, RouterProvider } from "react-router-dom";

import { routes } from "./router.tsx";

const router = createBrowserRouter(routes);

const App = () => <RouterProvider router={router} />;

export default App;
