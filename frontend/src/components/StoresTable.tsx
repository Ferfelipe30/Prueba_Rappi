
const stores = [
  { id: "T001", name: "Tienda Centro", city: "Bogotá", availability: 98 },
  { id: "T002", name: "Tienda Norte", city: "Medellín", availability: 86 },
  { id: "T003", name: "Tienda Sur", city: "Cali", availability: 72 },
  { id: "T004", name: "Tienda Principal", city: "Bogotá", availability: 95 },
  { id: "T005", name: "Tienda Occidente", city: "Cali", availability: 81 },
];

export default function StoresTable() {
  return (
    <div className="table-card">
      <div className="section-header">
        <div>
          <h3>Disponibilidad por tienda</h3>
          <p>Resumen de los establecimientos registrados</p>
        </div>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre de tienda</th>
              <th>Ciudad</th>
              <th>Disponibilidad</th>
              <th>Estado</th>
            </tr>
          </thead>

          <tbody>
            {stores.map((store) => (
              <tr key={store.id}>
                <td>{store.id}</td>
                <td><strong>{store.name}</strong></td>
                <td>{store.city}</td>
                <td>
                  <div className="progress-cell">
                    <div className="progress">
                      <div
                        style={{
                          width: `${store.availability}%`,
                        }}
                      />
                    </div>
                    <span>{store.availability}%</span>
                  </div>
                </td>
                <td>
                  <span
                    className={`status ${
                      store.availability >= 90
                        ? "available"
                        : "warning"
                    }`}
                  >
                    {store.availability >= 90
                      ? "Disponible"
                      : "Revisar"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}