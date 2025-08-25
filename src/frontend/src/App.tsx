import { RouterProvider } from "react-router-dom";
import { router } from "./routes";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const qc = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <div className="min-h-screen flex flex-col">
        <div>Debug: Home mounted</div>
        <Navbar />
        <main className="flex-1">
          <RouterProvider router={router} />
        </main>
        <Footer />
      </div>
    </QueryClientProvider>
  );
}
