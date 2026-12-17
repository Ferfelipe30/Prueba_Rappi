
import {
  LayoutDashboard,
  MessageSquare,
  Store,
  Settings,
  ChartNoAxesCombined,
  Upload,
  FileSpreadsheet,
} from "lucide-react";

interface SidebarProps {
  active: string;
  onChange: (section: string) => void;
}

export default function Sidebar({ active, onChange }: SidebarProps) {
  const items = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "chatbot", label: "Asistente IA", icon: MessageSquare },
    { id: "stores", label: "Tiendas", icon: Store },
    { id: "csv-data", label: "Archivos CSV", icon: FileSpreadsheet },
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <ChartNoAxesCombined size={25} />
        </div>
        <div>
          <h2>StoreAnalytics</h2>
          <span>Disponibilidad inteligente</span>
        </div>
      </div>

      <p className="menu-title">MENÚ PRINCIPAL</p>

      <nav>
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => onChange(item.id)}
              className={`nav-item ${
                active === item.id ? "active" : ""
              }`}
            >
              <Icon size={19} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <button className="nav-item">
          <Settings size={19} />
          Configuración
        </button>
        <div className="profile">
          <div className="avatar">AD</div>
          <div>
            <strong>Administrador</strong>
            <span>Panel de control</span>
          </div>
        </div>
        <button className="nav-item" onClick={() => onChange("upload")}>
          <Upload size={18} />
          Cargar archivos CSV
        </button>
      </div>
    </aside>
  );
}