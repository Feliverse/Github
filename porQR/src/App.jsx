import { useEffect, useMemo, useState } from "react";
import { deleteMemory, getMemories, saveMemory } from "./storage.js";

const PROFILE_KEY = "porQR.memorial.profile.v1";
const MAX_FILE_SIZE = 50 * 1024 * 1024;
const EMPTY_PROFILE = {
  name: "",
  born: "",
  died: "",
  dedication: "",
  phrase: "",
};

function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function MemoryCard({ memory, onDelete }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    const objectUrl = URL.createObjectURL(memory.file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [memory.file]);

  return (
    <article className="memory-card">
      <div className="memory-media">
        {memory.type.startsWith("video/") ? (
          <video src={url} controls preload="metadata" aria-label={memory.name} />
        ) : (
          <img src={url} alt={memory.name} loading="lazy" />
        )}
        <span className="media-kind">{memory.type.startsWith("video/") ? "Video" : "Fotografía"}</span>
      </div>
      <div className="memory-caption">
        <span>{memory.name}</span>
        <button
          aria-label={`Eliminar ${memory.name}`}
          className="icon-button delete-button"
          onClick={() => onDelete(memory)}
          title="Eliminar recuerdo"
          type="button"
        >
          <TrashIcon />
        </button>
      </div>
    </article>
  );
}

function EditProfileDialog({ profile, onClose, onSave }) {
  const [form, setForm] = useState(profile);
  const [error, setError] = useState("");

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function submit(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("Escribe el nombre de tu ser querido para guardar el recuerdo.");
      return;
    }
    if (form.born && form.died && form.born > form.died) {
      setError("La fecha de nacimiento debe ser anterior a la fecha de defunción.");
      return;
    }
    if (!onSave({ ...form, name: form.name.trim() })) {
      setError("No pudimos guardar los datos. Revisa el espacio disponible en tu navegador.");
    }
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-labelledby="profile-title" aria-modal="true" className="dialog" role="dialog">
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">Su historia, con cariño</span>
            <h2 id="profile-title">Datos del recuerdo</h2>
          </div>
          <button aria-label="Cerrar" className="icon-button close-button" onClick={onClose} type="button">
            <CloseIcon />
          </button>
        </div>
        <form className="profile-form" onSubmit={submit}>
          <label>
            Nombre completo <span className="required">*</span>
            <input autoFocus maxLength="100" name="name" onChange={updateField} required value={form.name} />
          </label>
          <div className="date-fields">
            <label>
              Fecha de nacimiento
              <input max={form.died || undefined} name="born" onChange={updateField} type="date" value={form.born} />
            </label>
            <label>
              Fecha de defunción
              <input min={form.born || undefined} name="died" onChange={updateField} type="date" value={form.died} />
            </label>
          </div>
          <label>
            Unas palabras sobre su vida
            <textarea
              maxLength="500"
              name="dedication"
              onChange={updateField}
              placeholder="Cuéntanos qué hacía especial su presencia..."
              rows="3"
              value={form.dedication}
            />
          </label>
          <label>
            Una frase que le recuerde
            <input
              maxLength="160"
              name="phrase"
              onChange={updateField}
              placeholder="Una frase, una enseñanza o un versículo"
              value={form.phrase}
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="button button-quiet" onClick={onClose} type="button">Cancelar</button>
            <button className="button button-primary" type="submit">Guardar recuerdo</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function CrossIcon() {
  return <span aria-hidden="true" className="cross-mark">✝</span>;
}

function PhotoIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m21 15-5-5L5 20" /></svg>;
}

function VideoIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m10 9 5 3-5 3z" /></svg>;
}

function TrashIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" /></svg>;
}

function CloseIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>;
}

export default function App() {
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [memories, setMemories] = useState([]);
  const [filter, setFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profileReady, setProfileReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem(PROFILE_KEY);
      if (savedProfile) setProfile({ ...EMPTY_PROFILE, ...JSON.parse(savedProfile) });
    } catch {
      setError("No pudimos leer los datos guardados en este navegador.");
    }
    setProfileReady(true);

    getMemories()
      .then(setMemories)
      .catch(() => setError("No pudimos cargar tus recuerdos. Comprueba que el almacenamiento del navegador esté disponible."))
      .finally(() => setLoading(false));
  }, []);

  const visibleMemories = useMemo(
    () => memories.filter((memory) => filter === "all" || (filter === "photos" ? memory.type.startsWith("image/") : memory.type.startsWith("video/"))),
    [filter, memories],
  );

  function saveProfile(nextProfile) {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
      setProfile(nextProfile);
      setDialogOpen(false);
      setNotice("Los datos del recuerdo se guardaron en este dispositivo.");
      setError("");
      return true;
    } catch {
      setError("No pudimos guardar los datos. Revisa el espacio disponible en tu navegador.");
      return false;
    }
  }

  async function addFiles(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const accepted = files.filter((file) => file.type.startsWith("image/") || file.type.startsWith("video/"));
    const tooLarge = accepted.filter((file) => file.size > MAX_FILE_SIZE);
    const eligible = accepted.filter((file) => file.size <= MAX_FILE_SIZE);
    if (accepted.length !== files.length || tooLarge.length) {
      setError(`Solo se aceptan fotos y videos de hasta 50 MB. ${files.length - eligible.length} archivo(s) no se pudieron agregar.`);
    } else {
      setError("");
    }

    try {
      const created = eligible.map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: file.name,
        type: file.type,
        file,
        createdAt: Date.now(),
      }));
      for (const memory of created) await saveMemory(memory);
      setMemories((current) => [...created, ...current].sort((a, b) => b.createdAt - a.createdAt));
      if (created.length) {
        setFilter("all");
        setNotice(`${created.length === 1 ? "El recuerdo se guardó" : `${created.length} recuerdos se guardaron`} en este dispositivo.`);
      }
    } catch {
      setError("No pudimos guardar los archivos. Es posible que el navegador se haya quedado sin espacio.");
    }
  }

  async function removeMemory(memory) {
    if (!window.confirm(`¿Eliminar "${memory.name}" de este dispositivo?`)) return;
    try {
      await deleteMemory(memory.id);
      setMemories((current) => current.filter((item) => item.id !== memory.id));
      setNotice("El recuerdo se eliminó de este dispositivo.");
      setError("");
    } catch {
      setError("No pudimos eliminar el archivo. Inténtalo de nuevo.");
    }
  }

  const dateRange = profile.born || profile.died
    ? `${profile.born ? formatDate(profile.born) : "—"}${profile.died ? ` — ${formatDate(profile.died)}` : ""}`
    : "";

  return (
    <div className="app-shell">
      <header className="site-header">
        <a aria-label="Inicio" className="brand" href="#inicio">
          <span className="brand-icon"><CrossIcon /></span>
          <span>Siempre en el corazón</span>
        </a>
        <nav aria-label="Navegación principal" className="main-nav">
          <a href="#recuerdos">Recuerdos</a>
          <a href="#oracion">Oración</a>
          <button className="button button-outline" disabled={!profileReady} onClick={() => setDialogOpen(true)} type="button">Editar memorial</button>
        </nav>
      </header>

      <main id="inicio">
        <section className="hero">
          <div className="hero-content">
            <div className="hero-emblem"><CrossIcon /></div>
            <p className="eyebrow hero-eyebrow">En memoria amorosa</p>
            <h1>{profileReady ? profile.name || "Un lugar para recordarte" : "Cargando recuerdo..."}</h1>
            {dateRange && <p className="life-dates">{dateRange}</p>}
            <span aria-hidden="true" className="gold-divider"><i /></span>
            <p className="hero-phrase">
              {profile.phrase ? `“${profile.phrase}”` : "Tu amor permanece en cada historia, cada sonrisa y cada oración."}
            </p>
            {profile.dedication && <p className="hero-dedication">{profile.dedication}</p>}
            {profileReady && !profile.name && (
              <button className="button button-light" onClick={() => setDialogOpen(true)} type="button">
                Personalizar memorial <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
          <div aria-hidden="true" className="hero-ornament ornament-left">✧</div>
          <div aria-hidden="true" className="hero-ornament ornament-right">✧</div>
          <span aria-hidden="true" className="hero-bottom-cross">✝</span>
        </section>

        <section aria-labelledby="memories-title" className="memories-section" id="recuerdos">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Una vida llena de momentos</span>
              <h2 id="memories-title">Recuerdos que nos unen</h2>
              <p className="section-intro">Fotografías y pequeños instantes que viven para siempre en nuestra memoria.</p>
            </div>
            <label className="button button-primary upload-button">
              <span aria-hidden="true">＋</span> Agregar recuerdos
              <input accept="image/*,video/*" multiple onChange={addFiles} type="file" />
            </label>
          </div>

          <div aria-label="Filtrar recuerdos" className="gallery-toolbar" role="group">
            <span className="memory-count">{memories.length} {memories.length === 1 ? "recuerdo" : "recuerdos"}</span>
            <div className="filter-buttons">
              <button aria-pressed={filter === "all"} className={filter === "all" ? "filter active" : "filter"} onClick={() => setFilter("all")} type="button">Todos</button>
              <button aria-pressed={filter === "photos"} className={filter === "photos" ? "filter active" : "filter"} onClick={() => setFilter("photos")} type="button"><PhotoIcon /> Fotos</button>
              <button aria-pressed={filter === "videos"} className={filter === "videos" ? "filter active" : "filter"} onClick={() => setFilter("videos")} type="button"><VideoIcon /> Videos</button>
            </div>
          </div>

          {error && <div className="notice error-notice" role="alert">{error}<button aria-label="Cerrar aviso" onClick={() => setError("")} type="button">×</button></div>}
          {notice && !error && <div className="notice success-notice" role="status">{notice}<button aria-label="Cerrar aviso" onClick={() => setNotice("")} type="button">×</button></div>}

          {loading ? (
            <div className="empty-gallery"><span className="loading-dot" /> Cargando recuerdos...</div>
          ) : visibleMemories.length ? (
            <div className="memory-grid">
              {visibleMemories.map((memory) => <MemoryCard key={memory.id} memory={memory} onDelete={removeMemory} />)}
            </div>
          ) : (
            <div className="empty-gallery">
              <div className="empty-icon">{filter === "videos" ? <VideoIcon /> : <PhotoIcon />}</div>
              <h3>{memories.length && filter !== "all" ? "Aún no hay recuerdos de este tipo" : "Aquí empieza una historia"}</h3>
              <p>{memories.length && filter !== "all" ? "Prueba otra categoría o agrega un nuevo recuerdo." : "Agrega fotografías y videos para compartir los momentos que atesoramos."}</p>
              <label className="button button-outline upload-empty">
                Agregar el primer recuerdo
                <input accept="image/*,video/*" multiple onChange={addFiles} type="file" />
              </label>
            </div>
          )}
          <p className="privacy-note"><span aria-hidden="true">◈</span> Tus recuerdos se guardan en este dispositivo. No se suben a internet.</p>
        </section>

        <section aria-labelledby="prayer-title" className="prayer-section" id="oracion">
          <div className="prayer-cross"><CrossIcon /></div>
          <span className="eyebrow">En la fe y en la esperanza</span>
          <h2 id="prayer-title">Una oración por su descanso</h2>
          <p className="prayer-text">
            Dale, Señor, el descanso eterno, y brille para su alma la luz perpetua.
            Descanse en paz. Amén.
          </p>
          <span className="prayer-signoff">Encomendamos su alma al amor infinito de Dios</span>
        </section>
      </main>

      <footer className="site-footer">
        <CrossIcon />
        <p>Con amor, por siempre en nuestra familia</p>
      </footer>

      {dialogOpen && <EditProfileDialog onClose={() => setDialogOpen(false)} onSave={saveProfile} profile={profile} />}
    </div>
  );
}
