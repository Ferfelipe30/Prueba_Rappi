
import { useState } from "react";
import {
  Bell,
  CalendarDays,
} from "lucide-react";

import Sidebar from "./components/Sidebar";
import StoresTable from "./components/StoresTable";
import Chatbot from "./components/Chatbot";
import CsvUpload from "./components/CsvUpload";
import CsvDataTable from "./components/CsvDataTable";
import Dashboard from "./components/Dashboard";

function App() {
  const [active, setActive] = useState("dashboard");
  const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0);

  return (
    <div className="app-layout">
      <Sidebar active={active} onChange={setActive} />

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>
              {active === "dashboard"
                ? "Dashboard"
                : active === "chatbot"
                ? "Asistente IA"
                : active === "csv-data"
                ? "Archivos CSV"
                : active === "upload"
                ? "Cargar archivo CSV"
                : "Tiendas"}
            </h1>
            <p>Panel de análisis de datos de archivos CSV</p>
          </div>

          <div className="topbar-actions">
            <div className="date-label">
              <CalendarDays size={17} />
              Datos guardados en Supabase
            </div>
            <button className="notification">
              <Bell size={19} />
            </button>
            <div className="avatar">AD</div>
          </div>
        </header>

        <div style={{ display: active === "dashboard" ? undefined : "none" }}>
          <Dashboard
            refreshKey={dashboardRefreshKey}
            onNavigate={setActive}
          />
        </div>

        {active === "chatbot" && <Chatbot />}

        {active === "stores" && (
          <section className="stores-page">
            <h2>Listado de tiendas</h2>
            <p>Consulta el estado de disponibilidad.</p>
            <StoresTable />
          </section>
        )}

        {active === "csv-data" && (
          <CsvDataTable onUpload={() => setActive("upload")} />
        )}

        {active === "upload" && (
          <CsvUpload
            onUploaded={() => setDashboardRefreshKey((key) => key + 1)}
          />
        )}
      </main>
    </div>
  );
}

export default App;