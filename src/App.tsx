import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Site from "./site/Site";

// O painel só é baixado por quem entra nele.
const Login = lazy(() => import("./panel/Login"));
const Panel = lazy(() => import("./panel/Panel"));

export default function App() {
  return <Suspense fallback={null}><Routes>
    <Route path="/" element={<Site />} />
    <Route path="/login" element={<Login />} />
    <Route path="/painel/:page?" element={<Panel />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense>;
}
