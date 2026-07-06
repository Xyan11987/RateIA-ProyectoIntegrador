import { useCallback, useEffect, useMemo, useState } from "react";
import {
  API_BASE_URL,
  createService,
  getGatewayHealth,
  getServices,
  getTopRankings,
} from "./api";

const emptyService = {
  name: "",
  category: "",
  description: "",
  url: "",
};

const systemLinks = [
  {
    name: "API Gateway",
    description: "API REST centralizada",
    url: `${API_BASE_URL}/health`,
    dynamic: true,
  },
  {
    name: "Swagger",
    description: "Documentación OpenAPI",
    url: `${API_BASE_URL}/docs`,
  },
  {
    name: "RabbitMQ",
    description: "Panel de mensajería",
    url: "http://127.0.0.1:15672",
  },
];

const formatRating = (value) => Number(value || 0).toFixed(2);

function App() {
  const [services, setServices] = useState([]);
  const [rankings, setRankings] = useState([]);
  const [form, setForm] = useState(emptyService);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gatewayOnline, setGatewayOnline] = useState(false);
  const [error, setError] = useState("");
  const [formMessage, setFormMessage] = useState({ type: "", text: "" });

  const loadData = useCallback(async () => {
    const [catalog, top] = await Promise.all([getServices(), getTopRankings()]);
    setServices(catalog);
    setRankings(top);
  }, []);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setError("");
        const health = await getGatewayHealth();
        setGatewayOnline(health.status === "ok");
        await loadData();
      } catch (requestError) {
        setGatewayOnline(false);
        setError(requestError.message);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [loadData]);

  const stats = useMemo(() => {
    const reviewed = services.filter((service) => Number(service.total_reviews) > 0).length;
    const reviews = services.reduce((total, service) => total + Number(service.total_reviews || 0), 0);
    return [
      { label: "Servicios registrados", value: services.length },
      { label: "Servicios con reseñas", value: reviewed },
      { label: "Reseñas registradas", value: reviews },
    ];
  }, [services]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setFormMessage({ type: "", text: "" });
      await createService({
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        url: form.url.trim(),
      });
      setForm(emptyService);
      await loadData();
      setFormMessage({ type: "success", text: "Servicio registrado correctamente." });
    } catch (requestError) {
      setFormMessage({ type: "error", text: requestError.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#inicio">
          <span>R</span>
          <strong>RateIA</strong>
        </a>
        <p className="sidebar-label">ADMINISTRACIÓN</p>
        <nav>
          <a className="active" href="#inicio"><span>⌂</span> Resumen</a>
          <a href="#registrar"><span>＋</span> Registrar servicio</a>
          <a href="#servicios"><span>▦</span> Servicios</a>
          <a href="#ranking"><span>↗</span> Ranking</a>
          <a href="#sistema"><span>●</span> Sistema</a>
        </nav>
        <div className={`gateway-badge ${gatewayOnline ? "online" : "offline"}`}>
          <span />
          Gateway {gatewayOnline ? "en línea" : "sin conexión"}
        </div>
      </aside>

      <main className="content">
        <header id="inicio" className="page-header">
          <div>
            <p className="eyebrow">CENTRO DE CONTROL</p>
            <h1>Panel Administrador RateIA</h1>
            <p>Gestiona el catálogo y supervisa el rendimiento de los servicios.</p>
          </div>
          <a className="docs-button" href={`${API_BASE_URL}/docs`} target="_blank" rel="noreferrer">
            Abrir Swagger ↗
          </a>
        </header>

        {error && <div className="alert error">No se pudieron cargar los datos: {error}</div>}

        <section className="stats-grid" aria-label="Resumen del sistema">
          {stats.map((stat, index) => (
            <article className="stat-card" key={stat.label}>
              <span className={`stat-icon icon-${index}`}>{["▦", "★", "✦"][index]}</span>
              <div>
                <strong>{loading ? "—" : stat.value}</strong>
                <p>{stat.label}</p>
              </div>
            </article>
          ))}
        </section>

        <section id="registrar" className="panel form-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">NUEVO REGISTRO</p>
              <h2>Registrar nueva app o servicio</h2>
            </div>
            <p>Agrega una herramienta al catálogo público de RateIA.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="name">Nombre</label>
              <input id="name" name="name" value={form.name} onChange={handleChange} placeholder="Ej.: Figma" required />
            </div>
            <div className="field">
              <label htmlFor="category">Categoría</label>
              <input id="category" name="category" value={form.category} onChange={handleChange} placeholder="Ej.: Diseño UI/UX" required />
            </div>
            <div className="field full-width">
              <label htmlFor="description">Descripción</label>
              <textarea id="description" name="description" value={form.description} onChange={handleChange} placeholder="Describe brevemente la herramienta y su utilidad." rows="4" required />
            </div>
            <div className="field full-width">
              <label htmlFor="url">URL</label>
              <input id="url" name="url" type="url" value={form.url} onChange={handleChange} placeholder="https://ejemplo.com" />
            </div>
            <div className="form-actions full-width">
              {formMessage.text && <p className={`form-message ${formMessage.type}`}>{formMessage.text}</p>}
              <button type="submit" disabled={saving}>
                {saving ? "Registrando…" : "Registrar servicio"}
              </button>
            </div>
          </form>
        </section>

        <section id="servicios" className="panel">
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">CATÁLOGO</p>
              <h2>Servicios registrados</h2>
            </div>
            <span className="count-pill">{services.length} registros</span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Servicio</th>
                  <th>Descripción</th>
                  <th>URL</th>
                  <th>Calificación</th>
                  <th>Reseñas</th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan="6" className="empty-state">Cargando servicios…</td></tr>}
                {!loading && services.map((service) => (
                  <tr key={service.id}>
                    <td><span className="id-chip">#{service.id}</span></td>
                    <td>
                      <strong>{service.name}</strong>
                      <small>{service.category}</small>
                    </td>
                    <td className="description-cell">{service.description}</td>
                    <td>
                      {service.url ? <a className="external-link" href={service.url} target="_blank" rel="noreferrer">Visitar ↗</a> : "—"}
                    </td>
                    <td><span className="rating">★ {formatRating(service.average_rating)}</span></td>
                    <td>{service.total_reviews || 0}</td>
                  </tr>
                ))}
                {!loading && !services.length && <tr><td colSpan="6" className="empty-state">No hay servicios registrados.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section id="ranking" className="panel ranking-panel">
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">RENDIMIENTO</p>
              <h2>Ranking general</h2>
            </div>
          </div>
          <div className="ranking-grid">
            {loading && <p className="empty-state">Cargando ranking…</p>}
            {!loading && rankings.map((service, index) => (
              <article className="ranking-card" key={service.id}>
                <span className={`position position-${index + 1}`}>{index + 1}</span>
                <div className="service-avatar">{service.name.charAt(0)}</div>
                <div className="ranking-info">
                  <h3>{service.name}</h3>
                  <p>{service.category}</p>
                </div>
                <div className="ranking-metric">
                  <strong>{formatRating(service.average_rating)}</strong>
                  <span>★ · {service.total_reviews || 0} reseñas</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="sistema" className="system-section">
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">INFRAESTRUCTURA</p>
              <h2>Estado del sistema</h2>
            </div>
          </div>
          <div className="system-grid">
            {systemLinks.map((item) => (
              <a href={item.url} target="_blank" rel="noreferrer" className="system-card" key={item.name}>
                <span className={`status-dot ${item.dynamic ? (gatewayOnline ? "online" : "offline") : "link"}`} />
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <small>{item.url}</small>
                </div>
                <span className="arrow">↗</span>
              </a>
            ))}
          </div>
        </section>

        <footer>RateIA · Panel administrativo</footer>
      </main>
    </div>
  );
}

export default App;
