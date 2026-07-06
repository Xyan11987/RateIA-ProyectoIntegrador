const services = [
  {
    name: "Trello",
    category: "Productividad",
    keywords: ["tareas", "equipo", "kanban", "organizar", "proyecto", "trabajo"],
    reason: "Útil para organizar tareas y tableros Kanban.",
  },
  {
    name: "Notion",
    category: "Productividad",
    keywords: ["notas", "documentos", "organizar", "base de datos", "wiki", "estudio"],
    reason: "Permite crear notas, documentación, bases de datos y espacios de trabajo.",
  },
  {
    name: "Asana",
    category: "Gestión de proyectos",
    keywords: ["proyecto", "equipo", "tareas", "seguimiento", "empresa"],
    reason: "Ayuda a gestionar proyectos, asignar tareas y revisar avances.",
  },
  {
    name: "Canva",
    category: "Diseño",
    keywords: ["diseño", "logo", "imagen", "presentación", "publicidad", "redes"],
    reason: "Sirve para crear diseños, presentaciones, logos y contenido visual.",
  },
  {
    name: "Slack",
    category: "Comunicación",
    keywords: ["chat", "comunicación", "mensajes", "equipo", "canales"],
    reason: "Facilita la comunicación por canales entre equipos de trabajo.",
  },
  {
    name: "Google Drive",
    category: "Almacenamiento",
    keywords: ["archivos", "almacenar", "nube", "documentos", "compartir"],
    reason: "Permite guardar y compartir archivos en la nube.",
  },
  {
    name: "Figma",
    category: "Diseño UI/UX",
    keywords: ["interfaz", "prototipo", "diseño", "ux", "ui", "app"],
    reason: "Es útil para diseñar interfaces, prototipos y experiencias de usuario.",
  },
];

const normalizeText = (text) => {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
};

const getRecommendations = (problem) => {
  const normalizedProblem = normalizeText(problem);

  const scoredServices = services.map((service) => {
    const score = service.keywords.reduce((total, keyword) => {
      return normalizedProblem.includes(normalizeText(keyword))
        ? total + 1
        : total;
    }, 0);

    return {
      name: service.name,
      category: service.category,
      reason: service.reason,
      score,
    };
  });

  const recommendations = scoredServices
    .filter((service) => service.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ score, ...service }) => service);

  if (recommendations.length > 0) {
    return recommendations;
  }

  return [
    {
      name: "Notion",
      category: "Productividad",
      reason: "Recomendación general para organizar información, tareas y documentación.",
    },
    {
      name: "Google Drive",
      category: "Almacenamiento",
      reason: "Recomendación general para guardar y compartir archivos.",
    },
  ];
};

module.exports = {
  getRecommendations,
};