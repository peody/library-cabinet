import React from "react";
import { CatalogPage, LandingPage } from "./pages/Catalog";
import { AdminPage } from "./pages/Admin";
import { LibraryPage } from "./pages/Library";

export default function App() {
  const shared = window.location.pathname.match(/^\/library\/([a-fA-F0-9]{64})(?:\/c\/([a-fA-F0-9-]{36}))?\/?$/);
  if (shared) return shared[2] ? <CatalogPage libraryToken={shared[1].toLowerCase()} cabinetId={shared[2].toLowerCase()}/> : <LibraryPage token={shared[1].toLowerCase()}/>;
  if (/^\/library(?:\/|$)/.test(window.location.pathname)) return <LibraryPage token="invalid"/>;
  const token = window.location.pathname.match(/^\/c\/([a-fA-F0-9]{64})\/?$/)?.[1];
  if (token) return <CatalogPage token={token.toLowerCase()}/>;
  if (window.location.pathname.startsWith("/c/")) return <CatalogPage token="invalid"/>;
  if (/^\/admin(?:\/|$)/.test(window.location.pathname)) return <AdminPage/>;
  return <LandingPage/>;
}
