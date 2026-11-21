import { HashRouter, MemoryRouter, Navigate, Route, Routes } from "react-router-dom";
import { StoreProvider, useStore } from "./lib/store";
import { ToastProvider } from "./ui/Toast";
import Shell, { Guard, Home, NotFound, RequireAuth } from "./components/Shell";
import Login from "./pages/Login";
import { GarzonLayout, Listos, Mesa, Mesas } from "./pages/Garzon";
import Station from "./pages/Station";
import MesasNfc from "./pages/MesasNfc";
import { Caja } from "./pages/Caja";
import { CombosAdmin } from "./pages/Combos";
import { Gastos } from "./pages/Gastos";
import { Inventario } from "./pages/Inventario";
import { MenuAdmin } from "./pages/MenuAdmin";
import { Reportes } from "./pages/Reportes";
import { Permisos } from "./pages/Roles";
import { Usuarios } from "./pages/Usuarios";
import { Propietario } from "./pages/Propietario";

// adaptador: las páginas de gestión reciben el estado como props
function W({ C, view, ...extra }) {
  const { s, d, session, user } = useStore();
  return <Guard view={view}><C s={s} d={d} session={session} me={user} {...extra} /></Guard>;
}
const G = ({ view, children }) => <Guard view={view}>{children}</Guard>;

// En vistas previas embebidas (about:srcdoc) el router por hash no puede resolver URLs: se usa memoria
const Router = typeof window !== "undefined" && window.location.protocol === "about:" ? MemoryRouter : HashRouter;

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<RequireAuth><Shell /></RequireAuth>}>
              <Route index element={<Home />} />
              <Route element={<GarzonLayout />}>
                <Route path="mesas" element={<G view="garzon"><Mesas /></G>} />
                <Route path="mesa/:n" element={<G view="garzon"><Mesa /></G>} />
                <Route path="listos" element={<G view="garzon"><Listos /></G>} />
              </Route>
              <Route path="mesa" element={<Navigate to="/mesas" replace />} />
              <Route path="cocina" element={<G view="cocina"><Station station="cocina" /></G>} />
              <Route path="bar" element={<G view="bar"><Station station="bar" /></G>} />
              <Route path="caja" element={<W C={Caja} view="caja" />} />
              <Route path="inventario" element={<W C={Inventario} view="inventario" />} />
              <Route path="reportes" element={<W C={Reportes} view="reportes" />} />
              <Route path="gastos" element={<W C={Gastos} view="gastos" />} />
              <Route path="menu" element={<W C={MenuAdmin} view="menu" />} />
              <Route path="combos" element={<W C={CombosAdmin} view="combos" />} />
              <Route path="mesas-nfc" element={<G view="mesas"><MesasNfc /></G>} />
              <Route path="propietario" element={<W C={Propietario} view="propietario" />} />
              <Route path="usuarios" element={<W C={Usuarios} view="usuarios" />} />
              <Route path="roles" element={<W C={Permisos} view="permisos" />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Router>
      </ToastProvider>
    </StoreProvider>
  );
}
