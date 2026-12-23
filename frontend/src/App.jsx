import { lazy, Suspense, useState, useEffect } from "react";
import "./design.css";
import Storefront from "./features/storefront/Storefront";
const Staff = lazy(() => import("./features/staff/Staff"));
export default function App() {
  const [hash, route] = useState(location.hash);
  useEffect(() => {
    const change = () => {
      route(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  if (
    hash === "#staff" ||
    (!hash && location.pathname === "/restaurant-dashboard")
  )
    return (
      <Suspense fallback={<p>Loading dashboard…</p>}>
        <Staff
          onExit={() => {
            location.hash = "menu";
          }}
        />
      </Suspense>
    );
  return <Storefront />;
}
