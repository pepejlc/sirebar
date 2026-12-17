import { type ReactNode } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { ToastProvider } from "./toast";
import { Layout } from "./components/Layout";
import { homePath } from "./lib/format";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Salas from "./pages/Salas";
import Venta from "./pages/Venta";
import Cocina from "./pages/Cocina";
import Caja from "./pages/Caja";
import Productos from "./pages/Productos";
import Clientes from "./pages/Clientes";
import Reservas from "./pages/Reservas";
import Usuarios from "./pages/Usuarios";
import Reportes from "./pages/Reportes";
import type { Role } from "./types";

function Protected() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

function RoleGate({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return null;
  if (!roles.includes(user.rol)) return <Navigate to={homePath(user.rol)} replace />;
  return <>{children}</>;
}

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? homePath(user.rol) : "/login"} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<Protected />}>
            <Route element={<Layout />}>
              <Route index element={<HomeRedirect />} />
              <Route
                path="/panel"
                element={
                  <RoleGate roles={["admin", "cajero", "mesero"]}>
                    <Dashboard />
                  </RoleGate>
                }
              />
              <Route
                path="/salon"
                element={
                  <RoleGate roles={["admin", "cajero", "mesero"]}>
                    <Salas />
                  </RoleGate>
                }
              />
              <Route
                path="/venta/:id"
                element={
                  <RoleGate roles={["admin", "cajero", "mesero"]}>
                    <Venta />
                  </RoleGate>
                }
              />
              <Route
                path="/cocina"
                element={
                  <RoleGate roles={["admin", "cocina"]}>
                    <Cocina />
                  </RoleGate>
                }
              />
              <Route
                path="/caja"
                element={
                  <RoleGate roles={["admin", "cajero"]}>
                    <Caja />
                  </RoleGate>
                }
              />
              <Route
                path="/reservas"
                element={
                  <RoleGate roles={["admin", "cajero", "mesero"]}>
                    <Reservas />
                  </RoleGate>
                }
              />
              <Route
                path="/productos"
                element={
                  <RoleGate roles={["admin"]}>
                    <Productos />
                  </RoleGate>
                }
              />
              <Route
                path="/clientes"
                element={
                  <RoleGate roles={["admin", "cajero", "mesero"]}>
                    <Clientes />
                  </RoleGate>
                }
              />
              <Route
                path="/usuarios"
                element={
                  <RoleGate roles={["admin"]}>
                    <Usuarios />
                  </RoleGate>
                }
              />
              <Route
                path="/reportes"
                element={
                  <RoleGate roles={["admin"]}>
                    <Reportes />
                  </RoleGate>
                }
              />
            </Route>
          </Route>

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}
