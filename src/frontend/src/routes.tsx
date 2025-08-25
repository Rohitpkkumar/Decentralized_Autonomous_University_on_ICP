import { createBrowserRouter } from "react-router-dom";
import Home from "./pages/Home";
import Course from "./pages/Course";
import Dashboard from "./pages/Dashboard";
import Governance from "./pages/Governance";
import Certificates from "./pages/Certificates";

export const router = createBrowserRouter([
  { path: "/", element: <Home /> },
  { path: "/course/:id", element: <Course /> },
  { path: "/dashboard", element: <Dashboard /> },
  { path: "/governance", element: <Governance /> },
  { path: "/certificates", element: <Certificates /> },
]);
