import { useCallback, useEffect, useState } from "react";
import {
  createReview,
  getServices,
  getTopRankings,
  searchRecommendations,
  login,
  register,
} from "./api";

const initialReview = {
  serviceId: "",
  userName: "",
  rating: "5",
  comment: "",
};

const Stars = ({ value = 0 }) => (
  <span className="stars" aria-label={`${value} de 5 estrellas`}>
    {"★".repeat(Math.round(Number(value)))}
    <span>{"★".repeat(5 - Math.round(Number(value)))}</span>
  </span>
);

function App() {
  // Autenticación State
  const [token, setToken] = useState(localStorage.getItem("rateia_token") || "");
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("rateia_user") || "null"));
  const [authMode, setAuthMode] = useState("login"); // "login" | "register"
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [authValidationErrors, setAuthValidationErrors] = useState({});
  const [authLoading, setAuthLoading] = useState(false);

  // App State
  const [services, setServices] = useState([]);
  const [rankings, setRankings] = useState([]);
  const [problem, setProblem] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [review, setReview] = useState(initialReview);
  const [initialLoading, setInitialLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [pageError, setPageError] = useState("");
  const [searchMessage, setSearchMessage] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    const [catalog, top] = await Promise.all([getServices(), getTopRankings()]);
    setServices(catalog);
    setRankings(top);
    setReview((current) => ({
      ...current,
      userName: user?.name || "",
      serviceId: current.serviceId || String(catalog[0]?.id || ""),
    }));
  }, [token, user]);

  useEffect(() => {
    if (!token) return;
    const loadInitialData = async () => {
      try {
        setPageError("");
        await loadDashboard();
      } catch (error) {
        setPageError(error.message);
      } finally {
        setInitialLoading(false);
      }
    };

    loadInitialData();
  }, [token, loadDashboard]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthValidationErrors({});

    // Validaciones basicas del formulario
    const errors = {};
    if (authMode === "register" && !authForm.name.trim()) {
      errors.name = "El nombre es obligatorio.";
    }
    if (!authForm.email.trim()) {
      errors.email = "El correo electrónico es obligatorio.";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(authForm.email)) {
        errors.email = "Formato de correo electrónico inválido.";
      }
    }
    if (!authForm.password) {
      errors.password = "La contraseña es obligatoria.";
    } else if (authForm.password.length < 6) {
      errors.password = "La contraseña debe tener al menos 6 caracteres.";
    } else if (authForm.password.length > 50) {
      errors.password = "La contraseña no puede exceder los 50 caracteres.";
    }

    if (Object.keys(errors).length > 0) {
      setAuthValidationErrors(errors);
      return;
    }

    try {
      setAuthLoading(true);
      if (authMode === "login") {
        const data = await login(authForm.email, authForm.password);
        localStorage.setItem("rateia_token", data.token);
        localStorage.setItem("rateia_user", JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
        setReview((current) => ({ ...current, userName: data.user.name }));
      } else {
        await register(authForm.name, authForm.email, authForm.password);
        setAuthMode("login");
        setAuthForm({ name: "", email: authForm.email, password: "" });
        setAuthError("¡Registro exitoso! Ya puedes iniciar sesión.");
      }
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("rateia_token");
    localStorage.removeItem("rateia_user");
    setToken("");
    setUser(null);
    setAuthForm({ name: "", email: "", password: "" });
    setAuthError("");
  };

  const handleRecommendationSearch = async (event) => {
    event.preventDefault();
    const cleanProblem = problem.trim();

    if (cleanProblem.length < 5) {
      setSearchMessage("Describe tu problema con al menos 5 caracteres.");
      return;
    }

    try {
      setSearching(true);
      setSearchMessage("");
      const data = await searchRecommendations(cleanProblem);
      setRecommendations(data.recommendations || []);
      if (!data.recommendations?.length) {
        setSearchMessage("No encontramos recomendaciones para esta búsqueda.");
      }
    } catch (error) {
      setRecommendations([]);
      setSearchMessage(error.message);
    } finally {
      setSearching(false);
    }
  };

  const handleReviewChange = (event) => {
    const { name, value } = event.target;
    setReview((current) => ({ ...current, [name]: value }));
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();

    if (!review.serviceId || !review.userName.trim()) {
      setReviewMessage("Selecciona una app y escribe tu nombre.");
      return;
    }

    try {
      setSubmittingReview(true);
      setReviewMessage("");
      await createReview({
        serviceId: Number(review.serviceId),
        userName: review.userName.trim(),
        rating: Number(review.rating),
        comment: review.comment.trim(),
      });
      await loadDashboard();
      setReview((current) => ({
        ...initialReview,
        userName: user?.name || "",
        serviceId: current.serviceId,
      }));
      setReviewMessage("¡Gracias! Tu reseña se publicó correctamente.");
    } catch (error) {
      setReviewMessage(error.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  // Si no está autenticado, mostrar formulario de Login/Registro
  if (!token) {
    return (
      <div className="login-screen">
        <div className="login-card">
          <div className="brand">
            <span>R</span> &nbsp;RateIA
          </div>
          <h2>{authMode === "login" ? "Iniciar Sesión" : "Crear Cuenta"}</h2>
          <p className="subtitle">
            {authMode === "login"
              ? "Ingresa tus credenciales para acceder a la plataforma."
              : "Regístrate para calificar y recibir recomendaciones."}
          </p>

          <form onSubmit={handleAuthSubmit}>
            {authMode === "register" && (
              <div className="field full-width">
                <label htmlFor="auth-name">Nombre completo</label>
                <input
                  id="auth-name"
                  type="text"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  placeholder="Ej.: Juan Pérez"
                  maxLength={100}
                />
                {authValidationErrors.name && (
                  <span className="validation-error">{authValidationErrors.name}</span>
                )}
              </div>
            )}

            <div className="field full-width">
              <label htmlFor="auth-email">Correo electrónico</label>
              <input
                id="auth-email"
                type="text"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                placeholder="juan@example.com"
                maxLength={150}
              />
              {authValidationErrors.email && (
                <span className="validation-error">{authValidationErrors.email}</span>
              )}
            </div>

            <div className="field full-width">
              <label htmlFor="auth-password">Contraseña</label>
              <input
                id="auth-password"
                type="password"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                placeholder="Mínimo 6 caracteres"
                maxLength={50}
              />
              {authValidationErrors.password && (
                <span className="validation-error">{authValidationErrors.password}</span>
              )}
            </div>

            <button type="submit" disabled={authLoading} style={{ width: "100%", marginTop: "12px" }}>
              {authLoading ? "Cargando..." : authMode === "login" ? "Ingresar" : "Registrarse"}
            </button>

            {authError && (
              <p className={`form-message full-width ${authError.includes("exitoso") || authError.includes("exitosa") ? "success" : "error"}`}>
                {authError}
              </p>
            )}
          </form>

          <div className="toggle-mode">
            {authMode === "login" ? (
              <>
                ¿No tienes cuenta?{" "}
                <button type="button" onClick={() => { setAuthMode("register"); setAuthError(""); setAuthValidationErrors({}); }}>
                  Regístrate aquí
                </button>
              </>
            ) : (
              <>
                ¿Ya tienes una cuenta?{" "}
                <button type="button" onClick={() => { setAuthMode("login"); setAuthError(""); setAuthValidationErrors({}); }}>
                  Inicia sesión aquí
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <header className="hero">
        <nav className="nav container">
          <a className="brand" href="#inicio" aria-label="Inicio de RateIA">
            <span>R</span> RateIA
          </a>
          <div className="nav-links" style={{ display: "flex", alignItems: "center" }}>
            <a href="#catalogo">Catálogo</a>
            <a href="#ranking">Ranking</a>
            <a href="#calificar">Calificar</a>
            <span style={{ color: "rgba(255, 255, 255, 0.2)", marginInline: "10px" }}>|</span>
            <span className="user-indicator" style={{ display: "inline-flex", gap: "10px", alignItems: "center" }}>
              <span>{user?.name}</span>
              <button className="logout-btn" onClick={handleLogout}>Salir</button>
            </span>
          </div>
        </nav>

        <div id="inicio" className="hero-content container">
          <div>
            <p className="eyebrow">DECIDE MEJOR, MÁS RÁPIDO</p>
            <h1>RateIA - Recomendador de apps y servicios</h1>
            <p className="hero-copy">
              Cuéntanos qué necesitas y encuentra herramientas útiles respaldadas
              por recomendaciones inteligentes y reseñas reales.
            </p>
          </div>

          <form className="search-panel" onSubmit={handleRecommendationSearch}>
            <label htmlFor="problem">Buscar solución con IA</label>
            <p>Describe el problema que quieres resolver.</p>
            <textarea
              id="problem"
              value={problem}
              onChange={(event) => setProblem(event.target.value)}
              placeholder="Ej.: necesito organizar tareas de mi equipo"
              rows="4"
            />
            <button type="submit" disabled={searching}>
              {searching ? "Buscando…" : "Buscar recomendaciones"}
            </button>
            {searchMessage && <p className="form-message error">{searchMessage}</p>}
          </form>
        </div>
      </header>

      <main>
        {recommendations.length > 0 && (
          <section className="section recommendations-section">
            <div className="container">
              <div className="section-heading">
                <p className="eyebrow">RESULTADOS PARA TI</p>
                <h2>Recomendaciones</h2>
              </div>
              <div className="card-grid">
                {recommendations.map((item) => (
                  <article className="recommendation-card" key={`${item.name}-${item.category}`}>
                    <div className="app-icon">{item.name.charAt(0)}</div>
                    <div>
                      <span className="category">{item.category}</span>
                      <h3>{item.name}</h3>
                      <p>{item.reason}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        <section id="catalogo" className="section container">
          <div className="section-heading split-heading">
            <div>
              <p className="eyebrow">EXPLORA LAS OPCIONES</p>
              <h2>Catálogo de apps y servicios</h2>
            </div>
            <p>Compara herramientas, valoraciones y opiniones de la comunidad.</p>
          </div>

          {initialLoading && <p className="state-message">Cargando catálogo…</p>}
          {pageError && <p className="state-message error">{pageError}</p>}
          {!initialLoading && !pageError && (
            <div className="catalog-grid">
              {services.map((service) => (
                <article className="service-card" key={service.id}>
                  <div className="service-topline">
                    <div className="app-icon">{service.name.charAt(0)}</div>
                    <span className="category">{service.category}</span>
                  </div>
                  <h3>{service.name}</h3>
                  <p>{service.description}</p>
                  <div className="rating-row">
                    <Stars value={service.average_rating} />
                    <strong>{Number(service.average_rating || 0).toFixed(1)}</strong>
                    <span>({service.total_reviews || 0} reseñas)</span>
                  </div>
                  {service.url && (
                    <a className="text-link" href={service.url} target="_blank" rel="noreferrer">
                      Visitar sitio <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section id="ranking" className="section ranking-section">
          <div className="container ranking-layout">
            <div className="ranking-intro">
              <p className="eyebrow">LAS FAVORITAS</p>
              <h2>Ranking de la comunidad</h2>
              <p>Las herramientas mejor valoradas por quienes ya las probaron.</p>
            </div>
            <div className="ranking-list">
              {initialLoading && <p className="state-message">Cargando ranking…</p>}
              {!initialLoading && rankings.map((service, index) => (
                <article className="ranking-item" key={service.id}>
                  <span className="rank-number">{String(index + 1).padStart(2, "0")}</span>
                  <div className="app-icon small">{service.name.charAt(0)}</div>
                  <div className="ranking-name">
                    <h3>{service.name}</h3>
                    <span>{service.category}</span>
                  </div>
                  <div className="ranking-score">
                    <strong>{Number(service.average_rating || 0).toFixed(1)}</strong>
                    <Stars value={service.average_rating} />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="calificar" className="section container review-section">
          <div className="review-copy">
            <p className="eyebrow">COMPARTE TU EXPERIENCIA</p>
            <h2>Calificar una app</h2>
            <p>
              Tu opinión ayuda a otras personas a elegir la herramienta adecuada.
              La reseña se reflejará en el catálogo y el ranking.
            </p>
          </div>

          <form className="review-form" onSubmit={handleReviewSubmit}>
            <div className="field full-width">
              <label htmlFor="serviceId">App o servicio</label>
              <select
                id="serviceId"
                name="serviceId"
                value={review.serviceId}
                onChange={handleReviewChange}
                required
              >
                <option value="" disabled>Selecciona una opción</option>
                {services.map((service) => (
                  <option value={service.id} key={service.id}>{service.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="userName">Tu nombre</label>
              <input
                id="userName"
                name="userName"
                value={review.userName}
                onChange={handleReviewChange}
                placeholder="Ej.: Diego"
                required
                disabled
              />
            </div>
            <div className="field">
              <label htmlFor="rating">Calificación</label>
              <select id="rating" name="rating" value={review.rating} onChange={handleReviewChange}>
                {[5, 4, 3, 2, 1].map((value) => (
                  <option value={value} key={value}>{value} de 5 estrellas</option>
                ))}
              </select>
            </div>
            <div className="field full-width">
              <label htmlFor="comment">Comentario</label>
              <textarea
                id="comment"
                name="comment"
                value={review.comment}
                onChange={handleReviewChange}
                placeholder="¿Cómo fue tu experiencia?"
                rows="4"
              />
            </div>
            <button className="full-width" type="submit" disabled={submittingReview || !services.length}>
              {submittingReview ? "Publicando…" : "Publicar reseña"}
            </button>
            {reviewMessage && (
              <p className={`form-message full-width ${reviewMessage.startsWith("¡") ? "success" : "error"}`}>
                {reviewMessage}
              </p>
            )}
          </form>
        </section>
      </main>

      <footer>
        <div className="container footer-content">
          <span className="brand"><span>R</span> RateIA</span>
          <p>Encuentra la herramienta correcta para cada desafío.</p>
        </div>
      </footer>
    </>
  );
}

export default App;
