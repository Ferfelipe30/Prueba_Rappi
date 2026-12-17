
import { useState } from "react";
import {
  Store,
  CheckCircle,
  AlertTriangle,
  Activity,
  Search,
  Bell,
  CalendarDays,
  Upload,
} from "lucide-react";

import Sidebar from "./components/Sidebar";
import StatCard from "./components/StatCard";
import AvailabilityChart from "./components/AvailabilityChart";
import StoresTable from "./components/StoresTable";
import Chatbot from "./components/Chatbot";
import CsvUpload from "./components/CsvUpload";

function App() {
  const [active, setActive] = useState("dashboard");
  const [view, setView] = useState("dashboard");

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
                : "Tiendas"}
            </h1>
            <p>Panel de análisis de disponibilidad de tiendas</p>
          </div>

          <div className="topbar-actions">
            <div className="date-label">
              <CalendarDays size={17} />
              Histórico de disponibilidad
            </div>
            <button className="notification">
              <Bell size={19} />
            </button>
            <div className="avatar">AD</div>
          </div>
        </header>

        {active === "dashboard" && (
          <>
            <div className="welcome">
              <div>
                <h2>Resumen de disponibilidad</h2>
                <p>
                  Visualiza y analiza el comportamiento
                  de tus tiendas.
                </p>
              </div>

              <div className="filter-date">
                <CalendarDays size={17} />
                Noviembre 2026
              </div>
            </div>

            <section className="stats-grid">
              <StatCard
                title="Total de tiendas"
                value="125"
                description="Tiendas registradas"
                icon={Store}
                color="#dbeafe"
              />

              <StatCard
                title="Disponibilidad general"
                value="93.5%"
                description="Promedio del periodo"
                icon={Activity}
                color="#dcfce7"
              />

              <StatCard
                title="Tiendas disponibles"
                value="112"
                description="Según el último registro"
                icon={CheckCircle}
                color="#d1fae5"
              />

              <StatCard
                title="Tiendas por revisar"
                value="13"
                description="Requieren seguimiento"
                icon={AlertTriangle}
                color="#fef3c7"
              />
            </section>

            <section className="dashboard-grid">
              <AvailabilityChart />

              <div className="insight-card">
                <h3>Indicadores clave</h3>
                <p>Resumen del comportamiento</p>

                <div className="insight-item">
                  <span>Disponibilidad objetivo</span>
                  <strong>95%</strong>
                </div>

                <div className="insight-item">
                  <span>Disponibilidad actual</span>
                  <strong>93.5%</strong>
                </div>

                <div className="insight-item">
                  <span>Tiendas por revisar</span>
                  <strong>13</strong>
                </div>

                <div className="insight-footer">
                  <Activity size={18} />
                  Analiza las tendencias históricas
                  para identificar oportunidades.
                </div>
              </div>
            </section>

            <StoresTable />

            <div className="quick-chat">
              <div>
                <h3>¿Necesitas analizar los datos?</h3>
                <p>
                  Pregunta a nuestro asistente inteligente
                  sobre la disponibilidad de las tiendas.
                </p>
              </div>

              <button onClick={() => setActive("chatbot")}>
                <Search size={17} />
                Consultar asistente
              </button>

              <button onClick={() => setView('upload')}>
                <Upload size={18} />
                Cargar archivos CSV
              </button>
            </div>
          </>
        )}

        {active === "chatbot" && <Chatbot />}

        {active === "stores" && (
          <section className="stores-page">
            <h2>Listado de tiendas</h2>
            <p>Consulta el estado de disponibilidad.</p>
            <StoresTable />
          </section>
        )}

        {view === 'upload' && <CsvUpload />}
      </main>
    </div>
  );
}

export default App;