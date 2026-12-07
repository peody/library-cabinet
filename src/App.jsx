import React from "react";
import { CatalogPage, LandingPage } from "./pages/Catalog";
import { AdminPage } from "./pages/Admin";

export default function App() {
  const token = window.location.pathname.match(/^\/c\/([a-fA-F0-9]{64})\/?$/)?.[1];
  if (token) return <CatalogPage token={token.toLowerCase()}/>;
  if (window.location.pathname.startsWith("/c/")) return <CatalogPage token="invalid"/>;
  if (/^\/admin(?:\/|$)/.test(window.location.pathname)) return <AdminPage/>;
  return <LandingPage/>;
}
