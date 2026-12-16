"use client";
import { useState, useEffect, FormEvent } from "react";
import {
  BookOpen,
  Heart,
  Search,
  MapPin,
  ChevronDown,
  Star,
  Video,
  SlidersHorizontal,
  ArrowRight,
  GraduationCap,
  CalendarDays,
  ArrowUpDown,
  Menu,
  CheckCircle2,
  NotebookPen,
  LayoutDashboard,
  LogOut,
} from "lucide-react";
import Dashboard from "./dashboard";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { auth as serverAuth } from "./auth";
import { createAuthClient } from "better-auth/react";
import { Dialog, DialogContent, DialogTitle } from "../components/ui/dialog";
import {
  calendar,
  Role,
  Viewer,
  panelPath,
  Teacher,
  Lesson,
  hours,
  modes,
  subjects,
  date,
} from "./model";
const auth = createAuthClient({
  plugins: [inferAdditionalFields<typeof serverAuth>()],
});
const normalize = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const format = (v: string) =>
  v.slice(0, 10).split("-").reverse().join("/") + v.slice(10);
const methods = ["Pix", "Crédito", "Débito"];
const titles = [
  "",
  "Entrar",
  "Criar conta",
  "Perfil do professor",
  "Agendar aula",
  "Pagamento",
  "Pagamento aprovado",
  "Minhas aulas",
  "Meus favoritos",
  "Dar aulas",
  "Como funciona",
  "Filtros",
  "Menu",
  "Central de ajuda",
];
type Data = {
  messages: { room: string; sender: string; body: string }[];
  teachers: Teacher[];
  user?: Viewer;
  favorites: string[];
  busy: Lesson[];
  reviews: Lesson[];
  lessons: Lesson[];
};
export default function Portal({ viewer }: { viewer?: Viewer }) {
  const [role, setRole] = useState<Role>("STUDENT");
  const [lessonId, setLessonId] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [data, setData] = useState<Data>({
    user: viewer,
    messages: [],
    teachers: [],
    favorites: [],
    busy: [],
    reviews: [],
    lessons: [],
  });
  const { user, favorites, lessons, reviews, busy } = data;
  const teaching = user?.role === "TEACHER";
  const [pendingFavorite, pending] = useState("");
  const [modal, M] = useState(0),
    [after, A] = useState(0),
    [err, E] = useState(""),
    [loading, L] = useState(false);
  const [q, Q] = useState(""),
    [city, C] = useState(""),
    [mode, F] = useState(""),
    [order, O] = useState("Relevância"),
    [limit, P] = useState(999),
    [time, T] = useState(""),
    [searched, S] = useState(false);
  const [selected, B] = useState(""),
    [subject, U] = useState(""),
    [type, V] = useState(modes[0]),
    [day, D] = useState(""),
    [hour, H] = useState(""),
    [qty, N] = useState(1),
    [pay, Y] = useState("Pix");
  const teachers = data.teachers.map((t) => {
    const r = reviews.filter((x) => x.teacher === t.id),
      count = r.length;
    return {
      ...t,
      count,
      rating: count ? r.reduce((a, x) => a + x.stars, 0) / count : 0,
    };
  });
  const t = teachers.find((x) => x.id === selected);
  const myProfile = teaching
    ? teachers.find((x) => x.id === user.id)
    : undefined;
  async function reload() {
    const r = await fetch("/api/data");
    if (!r.ok) throw Error();
    const current: Data = await r.json();
    if (
      viewer &&
      (viewer.id !== current.user?.id || viewer.role !== current.user?.role)
    ) {
      window.location.replace(
        current.user ? panelPath(current.user.role) : "/",
      );
      return;
    }
    setData(current);
    setLoaded(true);
    return current.user;
  }
  useEffect(() => {
    reload().catch(() => E("Erro ao carregar dados. Recarregue a página."));
  }, []);
  useEffect(() => {
    if (!viewer && modal !== 7) return;
    const timer = setInterval(() => reload().catch(() => {}), 12000);
    return () => clearInterval(timer);
  }, [viewer, modal]);
  function signOut() {
    run(async () => {
      const result = await auth.signOut();
      if (result.error) return E("Não foi possível sair. Tente novamente.");
      window.location.replace("/");
    });
  }
  function open(n: number) {
    if (!n) pending("");
    E("");
    M(n);
  }
  function gated(n: number) {
    if (user) open(n);
    else {
      setRole(n === 9 ? "TEACHER" : "STUDENT");
      A(n);
      open(2);
    }
  }
  async function run(fn: () => Promise<void>) {
    L(true);
    E("");
    try {
      await fn();
    } catch {
      E("Falha de conexão. Tente novamente.");
    } finally {
      L(false);
    }
  }
  function post(action: string, values: object, to = modal) {
    run(async () => {
      const r = await fetch("/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...values }),
      });
      const result = await r.json();
      await reload();
      if (result.error) E(result.error);
      else open(to);
    });
  }
  function form(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
  }
  function login(e: FormEvent<HTMLFormElement>) {
    const { email, password, name } = form(e);
    run(async () => {
      const res =
        modal === 1
          ? await auth.signIn.email({ email, password })
          : await auth.signUp.email({
              email,
              password,
              name: name.trim(),
              role,
            });
      if (res.error)
        return E(
          modal === 1
            ? "E-mail ou senha inválidos."
            : "Confira os dados ou entre com uma conta existente.",
        );
      const current = await reload();
      if (!current) return E("Não foi possível iniciar sua sessão.");
      if (current.role === "STUDENT" && after === 5) {
        open(5);
        return;
      }
      if (current.role === "STUDENT" && after === 8 && pendingFavorite) {
        await fetch("/api/data", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "favorite",
            teacher: pendingFavorite,
            add: true,
          }),
        });
        pending("");
        await reload();
      }
      window.location.assign(panelPath(current.role));
    });
  }
  const matches = teachers
    .filter(
      (x) =>
        normalize([x.name, ...x.subjects].join(" ")).includes(normalize(q)) &&
        (mode === "On-line" || normalize(x.city).includes(normalize(city))) &&
        x.price <= limit &&
        (!time || x.hours.includes(time)),
    )
    .sort((a, b) =>
      order === "Menor preço"
        ? a.price - b.price
        : order === "Maior preço"
          ? b.price - a.price
          : order === "Avaliação"
            ? b.rating - a.rating
            : 0,
    );
  function choose(x: Teacher) {
    B(x.id);
    U(
      x.subjects.find((s) => q && normalize(s).includes(normalize(q))) ||
        x.subjects[0],
    );
    V(mode || (city ? "Presencial" : modes[0]));
    D(date(1));
    H("");
    N(1);
    open(3);
  }
  function portrait(x: Teacher) {
    return x.photo ? (
      <img className="portrait" src={x.photo} alt={x.name} />
    ) : (
      <div className="portrait grid place-items-center bg-emerald-100 text-3xl">
        {x.name[0]}
      </div>
    );
  }
  function rating(x: Teacher) {
    return (
      <div className="flex items-center gap-1 text-sm">
        <Star size={16} fill="#ffb421" color="#ffb421" />
        <b>{x.rating ? x.rating.toFixed(1).replace(".", ",") : "Novo"}</b>{" "}
        <span>
          ({x.count} {x.count === 1 ? "avaliação" : "avaliações"})
        </span>
      </div>
    );
  }
  function card(x: Teacher) {
    const fav = favorites.includes(x.id);
    return (
      <article key={x.id}>
        <div className="flex items-center gap-4">
          {portrait(x)}
          <div>
            <h3>{x.name}</h3>
            {rating(x)}
          </div>
          {!teaching && (
            <button
              className="heart"
              aria-label={fav ? "Remover dos favoritos" : "Favoritar " + x.name}
              disabled={loading}
              onClick={() =>
                user
                  ? post("favorite", { teacher: x.id, add: !fav })
                  : (pending(x.id), gated(8))
              }
            >
              <Heart
                size={21}
                color={fav ? "#e95171" : "#75827e"}
                fill={fav ? "#e95171" : "none"}
              />
            </button>
          )}
        </div>
        <div className="tags">
          {x.subjects.map((s) => (
            <b key={s} className={"c" + subjects.indexOf(s)}>
              {s}
            </b>
          ))}
        </div>
        <p>{x.bio}</p>
        <div className="meta">
          <MapPin />
          {x.city}
          <i />
          <Video />
          On-line
        </div>
        <div className="bottom">
          <div>
            <strong>R$ {x.price}</strong> /hora
          </div>
          <button className="btn" onClick={() => choose(x)}>
            Ver perfil <ArrowRight size={17} />
          </button>
        </div>
      </article>
    );
  }
  function nav() {
    return (
      <>
        {viewer && user && (
          <a className="active" href={panelPath(user.role)}>
            Meu painel
          </a>
        )}
        {!viewer ? (
          <button
            className="active"
            onClick={() => {
              open(0);
              document.querySelector("main")?.scrollIntoView();
            }}
          >
            Encontrar professores
          </button>
        ) : teaching ? (
          <button onClick={() => open(9)}>
            {myProfile ? "Editar perfil" : "Criar perfil"}
          </button>
        ) : (
          <a href="/">Encontrar professores</a>
        )}
        {viewer ? (
          <button
            onClick={() => {
              open(0);
              document.querySelector("#agenda")?.scrollIntoView();
            }}
          >
            Minhas aulas
          </button>
        ) : (
          <button onClick={() => open(10)}>Como funciona</button>
        )}
        {!user && <button onClick={() => gated(9)}>Dar aulas</button>}
      </>
    );
  }
  function clear() {
    Q("");
    C("");
    F("");
    P(999);
    T("");
    S(false);
  }
  const slots = (t?.hours ?? []).filter(
    (h) =>
      !Array.from(
        { length: qty },
        (_, i) => date(i * 7, day || date(1)) + " " + h,
      ).some(
        (s) =>
          busy.some((b) => b.teacher === t.id && s === b.slot) ||
          lessons.some((l) => l.slot === s),
      ),
  );
  return (
    <>
      <header>
        <div className="wrap">
          <a href="/" className="brand">
            <BookOpen size={34} strokeWidth={2.7} />
            Aprende<em>+</em>
          </a>
          <nav>{nav()}</nav>
          <div className="actions">
            {!teaching && (
              <button aria-label="Favoritos" onClick={() => gated(8)}>
                <Heart size={21} />
              </button>
            )}
            {user ? (
              viewer ? (
                <button className="sign-out" onClick={signOut}>
                  <LogOut size={17} />
                  Sair
                </button>
              ) : (
                <a className="btn" href={panelPath(user.role)}>
                  <LayoutDashboard size={16} />
                  Meu painel
                </a>
              )
            ) : (
              <>
                <button
                  onClick={() => {
                    setRole("STUDENT");
                    A(0);
                    open(1);
                  }}
                >
                  Entrar
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    setRole("STUDENT");
                    A(0);
                    open(2);
                  }}
                >
                  Cadastrar-se
                </button>
              </>
            )}
            <button className="menu" aria-label="Menu" onClick={() => open(12)}>
              <Menu />
            </button>
          </div>
        </div>
      </header>
      {viewer ? (
        <>
          {!modal && err && (
            <p className="wrap text-red-700" role="alert">
              {err}
            </p>
          )}
          {loaded && user ? (
            <Dashboard
              user={user}
              teachers={teachers}
              favorites={favorites}
              lessons={lessons}
              reviews={reviews}
              choose={choose}
              showLesson={(id) => {
                setLessonId(id);
                open(7);
              }}
              edit={() => open(9)}
              showFavorites={() => open(8)}
            />
          ) : (
            !err && <main className="wrap">Carregando painel…</main>
          )}
        </>
      ) : (
        <>
          <section className="hero">
            <h1>
              Encontre seu professor <em>ideal</em>
            </h1>
            <p>Aulas particulares on-line ou presenciais, no seu ritmo.</p>
            <form
              className="search"
              onSubmit={(e) => {
                e.preventDefault();
                S(true);
                document.querySelector("main")?.scrollIntoView();
              }}
            >
              <label>
                <BookOpen />
                <input
                  placeholder="O que você quer aprender?"
                  aria-label="Disciplina ou professor"
                  value={q}
                  onChange={(e) => Q(e.target.value)}
                />
              </label>
              <label>
                <MapPin />
                <input
                  aria-label="Cidade"
                  placeholder="Cidade ou on-line"
                  onFocus={(e) => e.currentTarget.select()}
                  value={mode === "On-line" ? "On-line" : city}
                  onChange={(e) => {
                    F("");
                    C(e.target.value);
                  }}
                  list="cities"
                />
                <datalist id="cities">
                  {[...new Set(teachers.map((x) => x.city))].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </datalist>
              </label>
              <button
                className="btn"
                onClick={() => {
                  if (["online", "on-line"].includes(normalize(city))) {
                    C("");
                    F("On-line");
                  }
                }}
              >
                <Search size={21} />
                Buscar
              </button>
            </form>
            <div className="chips">
              {subjects.slice(0, 6).map((s) => (
                <button
                  key={s}
                  className={q === s ? "chosen" : ""}
                  onClick={() => Q(q === s ? "" : s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </section>
          <main className="wrap">
            <div className="toolbar">
              <div>
                <h2>Professores disponíveis</h2>
                <p>
                  {loaded && teachers.length > 0 && (
                    <>
                      {matches.length}{" "}
                      {matches.length === 1
                        ? "professor encontrado"
                        : "professores encontrados"}
                    </>
                  )}
                </p>
              </div>
              {teachers.length > 0 && (
                <div className="tools">
                  <button onClick={() => open(11)}>
                    <SlidersHorizontal />
                    Filtros{(limit < 999 || time || mode) && " •"}
                  </button>
                  <label>
                    <ArrowUpDown />
                    <select
                      aria-label="Ordenar"
                      value={order}
                      onChange={(e) => O(e.target.value)}
                    >
                      {[
                        "Relevância",
                        "Menor preço",
                        "Maior preço",
                        "Avaliação",
                      ].map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                    <ChevronDown />
                  </label>
                </div>
              )}
            </div>
            {(searched || q || city || mode || limit < 999 || time) && (
              <button className="link mb-4" onClick={clear}>
                Limpar busca e filtros
              </button>
            )}
            {!modal && err}
            <div className="cards">{matches.map(card)}</div>
            {!loaded && !err && <p role="status">Carregando professores…</p>}
            {loaded && !teachers.length && (
              <section
                className="empty-directory"
                aria-labelledby="empty-title"
              >
                <img src="/notebook.svg" width="152" height="116" alt="" />
                <div>
                  <h3 id="empty-title">Ainda não há professores cadastrados</h3>
                  <p>Os perfis aparecerão aqui assim que forem publicados.</p>
                  {(!user || teaching) && (
                    <button className="btn" onClick={() => gated(9)}>
                      <GraduationCap size={20} />{" "}
                      {teaching ? "Criar meu perfil" : "Quero dar aulas"}
                    </button>
                  )}
                </div>
              </section>
            )}
            {teachers.length > 0 && !matches.length && (
              <p>Nenhum resultado. Tente outra disciplina ou cidade.</p>
            )}
          </main>
        </>
      )}
      <footer className="wrap site-footer">
        <button onClick={() => open(13)}>Central de ajuda</button>
        {user && <button onClick={signOut}>Sair da conta</button>}
      </footer>
      <Dialog
        open={!!modal}
        onOpenChange={(v) => {
          if (!v && !loading) open(0);
        }}
      >
        <DialogContent aria-describedby={undefined} className="panel">
          <DialogTitle>
            {modal === 9
              ? myProfile
                ? "Editar perfil e horários"
                : "Criar perfil de professor"
              : modal === 7
                ? "Detalhes da aula"
                : titles[modal]}
          </DialogTitle>
          {modal === 12 && (
            <>
              {nav()}
              {!teaching && (
                <button onClick={() => gated(8)}>Meus favoritos</button>
              )}
            </>
          )}
          {(modal === 1 || modal === 2) && (
            <form onSubmit={login}>
              {modal === 2 && (
                <fieldset className="account-choice">
                  <legend>Tipo de conta</legend>
                  <div>
                    {(["STUDENT", "TEACHER"] as const).map((value) => {
                      const pupil = value === "STUDENT";
                      return (
                        <label key={value}>
                          <input
                            type="radio"
                            required
                            name="role"
                            value={value}
                            checked={role === value}
                            onChange={() => setRole(value)}
                          />
                          <span>
                            {pupil ? (
                              <GraduationCap size={24} />
                            ) : (
                              <NotebookPen size={22} />
                            )}
                            <b>{pupil ? "Aluno" : "Professor"}</b>
                            <small>
                              {pupil ? "Quero aprender" : "Quero dar aulas"}
                            </small>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {role === "TEACHER" && after === 5 && (
                    <p>
                      Para reservar uma aula, escolha Aluno. A conta de
                      professor abre o painel de ensino.
                    </p>
                  )}
                </fieldset>
              )}
              {t && after === 5 && (modal === 1 || role === "STUDENT") && (
                <p>
                  {t.name} • {format(day)} às {hour} • R$ {qty * t.price}
                </p>
              )}
              {modal === 2 && (
                <label>
                  Nome completo
                  <input name="name" required maxLength={60} pattern=".*\S.*" />
                </label>
              )}
              <label>
                E-mail
                <input name="email" required type="email" />
              </label>
              <label>
                Senha
                <input
                  name="password"
                  required
                  type="password"
                  minLength={8}
                  placeholder="Mínimo de 8 caracteres"
                />
              </label>
              <button className="btn" disabled={loading}>
                {modal === 1 ? "Entrar" : "Criar conta"}
                {after === 5 && (modal === 1 || role === "STUDENT")
                  ? " e ir para pagamento"
                  : ""}
              </button>
              <button
                type="button"
                className="link"
                onClick={() => open(modal === 1 ? 2 : 1)}
              >
                {modal === 1 ? "Criar uma conta" : "Já tenho conta • Entrar"}
              </button>
            </form>
          )}
          {!t && modal >= 3 && modal <= 6 && (
            <p>
              Este perfil não está mais disponível. Feche esta janela e escolha
              outro professor.
            </p>
          )}
          {t && modal >= 3 && modal <= 5 && (
            <div className="flex items-center gap-4">
              {portrait(t)}
              <div>
                <h3>{t.name}</h3>
                {rating(t)}
                <p>
                  R$ {t.price}/hora • {t.city}
                </p>
              </div>
            </div>
          )}
          {t && modal === 3 && (
            <>
              <b>{t.subjects.join(" • ")}</b>
              <p>{t.bio}</p>
              <p>On-line ou presencial • 60 minutos</p>
              <b>Horários diários (Brasília)</b>
              <p>{t.hours.join(" · ")}</p>
              {!teaching && user?.id !== t.id && (
                <button className="btn" onClick={() => open(4)}>
                  Agendar aula <CalendarDays size={18} />
                </button>
              )}
              <h3>Avaliações</h3>
              {reviews
                .filter((r) => r.teacher === t.id)
                .map((r, i) => (
                  <p key={i}>
                    ★ {r.stars} • {r.comment}
                  </p>
                ))}
              {!t.count && <p>Ainda sem avaliações.</p>}
            </>
          )}
          {t && modal === 4 && (
            <>
              <label>
                Disciplina
                <select value={subject} onChange={(e) => U(e.target.value)}>
                  {t.subjects.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Modalidade
                <select value={type} onChange={(e) => V(e.target.value)}>
                  {modes.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Plano
                <select
                  value={qty}
                  onChange={(e) => {
                    N(+e.target.value);
                    H("");
                  }}
                >
                  <option value={1}>Aula avulsa</option>
                  <option value={4}>4 aulas semanais no mesmo horário</option>
                </select>
              </label>
              <label>
                Data da primeira aula
                <input
                  type="date"
                  value={day}
                  min={date(1)}
                  max={date(90)}
                  onChange={(e) => {
                    D(e.target.value);
                    H("");
                  }}
                />
              </label>
              <b>Horários disponíveis (Brasília)</b>
              <div className="choices">
                {slots.map((h) => (
                  <button
                    key={h}
                    className={hour === h ? "chosen" : ""}
                    onClick={() => H(h)}
                  >
                    {h}
                  </button>
                ))}
                {!slots.length && "Tente outra data."}
              </div>
              <button
                className="btn"
                disabled={!hour || day < date(1) || day > date(90)}
                onClick={() => gated(5)}
              >
                Continuar • R$ {t.price * qty}
              </button>
            </>
          )}
          {t && modal === 5 && (
            <>
              <b>
                {subject} • {type} • {qty} × 60 min
              </b>
              <p>
                {Array.from({ length: qty }, (_, i) =>
                  format(date(i * 7, day)),
                ).join(", ")}{" "}
                às {hour} (Brasília)
              </p>
              <button className="link" onClick={() => open(4)}>
                Editar agendamento
              </button>
              <h3>Forma de pagamento</h3>
              <div className="choices">
                {methods.map((m) => (
                  <button
                    key={m}
                    className={pay === m ? "chosen" : ""}
                    onClick={() => Y(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <p>
                Pagamento simulado por {pay}. Nenhum valor será cobrado e nenhum
                dado bancário será solicitado.
              </p>
              <button
                disabled={loading}
                className="btn"
                onClick={() =>
                  post(
                    "book",
                    {
                      teacher: t.id,
                      subject,
                      day,
                      hour,
                      qty,
                      price: t.price,
                      mode: type,
                      payment: pay,
                    },
                    6,
                  )
                }
              >
                Pagar R$ {qty * t.price},00
              </button>
            </>
          )}
          {t && modal === 6 && (
            <>
              <CheckCircle2 size={48} color="#068760" />
              <h3>Reserva confirmada!</h3>
              <p>
                {subject} com {t.name} • {format(day)} às {hour}. Pagamento
                simulado de R$ {qty * t.price} via {pay}.
              </p>
              <a className="btn" href={panelPath("STUDENT")}>
                Ver minhas aulas
              </a>
            </>
          )}
          {modal === 7 && (
            <>
              {!lessons.some((l) => l.id === lessonId) && (
                <p>Esta aula não está mais na sua agenda.</p>
              )}
              {lessons
                .filter((l) => l.id === lessonId)
                .map((l) => {
                  const mine = l.teacher === user?.id,
                    teacher = teachers.find((x) => x.id === l.teacher);
                  if (!teacher)
                    return (
                      <p key={l.id}>
                        {l.subject} • {format(l.slot)} • Perfil indisponível
                      </p>
                    );
                  return (
                    <div className="lesson" key={l.id}>
                      <b>
                        {l.subject} com {mine ? l.name : teacher.name}
                      </b>
                      <p>
                        {format(l.slot)} • {l.mode}
                      </p>
                      <p>
                        Pago via {l.payment} • R$ {l.price} (simulação)
                      </p>
                      {mine && (
                        <p>
                          Repasse {l.done ? "simulado" : "previsto"} de R${" "}
                          {(l.price * 0.9).toFixed(2)} após comissão de 10%
                        </p>
                      )}
                      {l.done ? (
                        <>
                          <b>Aula concluída</b>
                          <p>{l.notes}</p>
                          {l.stars ? (
                            <p>
                              ★ {l.stars} {l.comment}
                            </p>
                          ) : (
                            !mine && (
                              <form
                                onSubmit={(e) => {
                                  const r = form(e);
                                  post("review", {
                                    ...r,
                                    id: l.id,
                                    stars: +r.stars,
                                  });
                                }}
                              >
                                <select name="stars">
                                  {[5, 4, 3, 2, 1].map((n) => (
                                    <option key={n} value={n}>
                                      {n} ★
                                    </option>
                                  ))}
                                </select>
                                <input
                                  name="comment"
                                  placeholder="Como foi sua aula?"
                                />
                                <button className="btn">Avaliar</button>
                              </form>
                            )
                          )}
                          {!mine && (
                            <button
                              className="link"
                              onClick={() => choose(teacher)}
                            >
                              Agendar outra aula
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          {l.mode === modes[0] ? (
                            <a
                              className="link"
                              target="_blank"
                              rel="noreferrer"
                              href={"https://meet.jit.si/aprende-" + l.room}
                            >
                              Entrar na sala de vídeo ↗
                            </a>
                          ) : (
                            <p>
                              {teacher.city} • Local a combinar com o
                              responsável
                            </p>
                          )}
                          <a
                            className="link"
                            download="aula.ics"
                            href={calendar(l)}
                          >
                            Adicionar lembrete ao calendário
                          </a>
                          <details>
                            <summary className="cursor-pointer">
                              Mensagens da aula
                            </summary>
                            {data.messages
                              .filter((m) => m.room === l.room)
                              .map((m, i) => (
                                <p key={i}>
                                  <b>
                                    {m.sender === user?.id
                                      ? "Você"
                                      : mine
                                        ? l.name
                                        : teacher.name}
                                  </b>{" "}
                                  {m.body}
                                </p>
                              ))}
                            <form
                              onSubmit={(e) => {
                                post("message", { id: l.id, ...form(e) });
                                e.currentTarget.reset();
                              }}
                            >
                              <input
                                required
                                name="body"
                                maxLength={500}
                                placeholder="Escrever mensagem"
                              />
                              <button className="btn" disabled={loading}>
                                Enviar
                              </button>
                            </form>
                          </details>
                          {mine && (
                            <form
                              onSubmit={(e) =>
                                post("done", { id: l.id, ...form(e) })
                              }
                            >
                              <input
                                name="notes"
                                placeholder="Progresso do aluno"
                              />
                              <button className="btn">
                                Confirmar realização
                              </button>
                            </form>
                          )}
                          <button
                            className="text-red-700"
                            onClick={() =>
                              confirm(
                                "Cancelar esta aula e simular o estorno?",
                              ) && post("cancel", { id: l.id }, 0)
                            }
                          >
                            Cancelar aula
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              <button className="link" onClick={() => open(0)}>
                Voltar ao painel
              </button>
            </>
          )}
          {modal === 8 && !teaching && (
            <>
              {teachers.filter((x) => favorites.includes(x.id)).map(card)}
              {!favorites.length && (
                <p>Toque no coração de um perfil para salvá-lo aqui.</p>
              )}
            </>
          )}
          {modal === 9 && teaching && (
            <form
              onSubmit={(e) => {
                const h = new FormData(e.currentTarget).getAll("hours"),
                  r = form(e);
                if (!h.length) return E("Escolha pelo menos um horário.");
                post("teach", { ...r, hours: h, price: +r.price }, 0);
                clear();
              }}
            >
              <p>
                Publique seu perfil para oferecer aulas presenciais e on-line.
                Comissão simulada de 10% por aula concluída.
              </p>
              <label>
                Disciplina
                <select name="subject" defaultValue={myProfile?.subjects[0]}>
                  {subjects.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Cidade
                <input
                  name="city"
                  defaultValue={myProfile?.city}
                  required
                  maxLength={40}
                />
              </label>
              <label>
                Preço por hora (R$)
                <input
                  name="price"
                  defaultValue={myProfile?.price}
                  type="number"
                  min={1}
                  max={999}
                  required
                />
              </label>
              <textarea
                name="bio"
                defaultValue={myProfile?.bio}
                placeholder="Conte sua experiência"
                maxLength={300}
                required
              />
              <b>Disponibilidade diária (Brasília)</b>
              <div className="flex flex-wrap gap-4">
                {hours.map((h) => (
                  <label key={h}>
                    <input
                      type="checkbox"
                      name="hours"
                      value={h}
                      defaultChecked={myProfile?.hours.includes(h)}
                    />{" "}
                    {h}
                  </label>
                ))}
              </div>
              <button className="btn" disabled={loading}>
                {myProfile ? "Salvar alterações" : "Publicar perfil"}
              </button>
            </form>
          )}
          {modal === 10 && (
            <>
              <b>1. Encontre um professor</b>
              <p>
                Pesquise por matéria ou cidade e compare perfis, preços e
                avaliações.
              </p>
              <b>2. Escolha sua aula</b>
              <p>
                Reserve uma hora ou quatro encontros semanais. Crie sua conta e
                confirme o pagamento simulado.
              </p>
              <b>3. Acompanhe seu progresso</b>
              <p>
                Em Minhas aulas, acesse a sala on-line e avalie o professor após
                a confirmação da aula.
              </p>
              <button className="btn" onClick={() => open(0)}>
                Começar
              </button>
            </>
          )}
          {modal === 11 && (
            <form
              onSubmit={(e) => {
                const r = form(e);
                F(r.mode);
                T(r.time);
                P(+r.limit);
                open(0);
              }}
            >
              <label>
                Modalidade
                <select defaultValue={mode} name="mode">
                  <option value="">Todas</option>
                  {modes.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label>
                Preço máximo por hora (R$)
                <input
                  type="number"
                  name="limit"
                  min={1}
                  max={999}
                  defaultValue={limit}
                  required
                />
              </label>
              <label>
                Horário (Brasília)
                <select name="time" defaultValue={time}>
                  <option value="">Qualquer horário</option>
                  {hours.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </label>
              <button className="btn">Aplicar filtros</button>
              <button
                type="button"
                onClick={() => {
                  clear();
                  open(0);
                }}
              >
                Limpar filtros
              </button>
            </form>
          )}
          {modal === 13 && (
            <>
              <b>Como cancelar?</b>
              <p>
                Abra Minhas aulas e selecione Cancelar aula antes do horário
                marcado. O estorno é simulado.
              </p>
              <b>Onde encontro o link da aula?</b>
              <p>
                Após o pagamento, clique em Entrar na sala de vídeo em Minhas
                aulas.
              </p>
              <a className="link" href="mailto:ajuda@aprende.example">
                Enviar e-mail ao suporte (demonstração)
              </a>
            </>
          )}
          {err && (
            <p role="alert" className="text-red-700">
              {err}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
