import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CalendarCheck,
  ChevronRight,
  Clock3,
  GraduationCap,
  Heart,
  MapPin,
  PencilLine,
  Search,
  Star,
  Users,
  Wallet,
  Video,
  NotebookPen,
  CircleCheck,
} from "lucide-react";
import type { Lesson, Teacher, Viewer } from "./model";

type Props = {
  user: Viewer;
  teachers: Teacher[];
  favorites: string[];
  lessons: Lesson[];
  reviews: Lesson[];
  choose: (teacher: Teacher) => void;
  showLesson: (id: number) => void;
  edit: () => void;
  showFavorites: () => void;
};

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function Dashboard({
  user,
  teachers,
  favorites,
  lessons,
  reviews,
  choose,
  showLesson,
  edit,
  showFavorites,
}: Props) {
  const [history, setHistory] = useState(false);
  const teaching = user.role === "TEACHER";
  const me = teachers.find((p) => p.id === user.id);
  const saved = teachers.filter((p) => favorites.includes(p.id));
  const scheduled = lessons.filter((l) => !l.done);
  const completed = lessons.filter((l) => l.done).reverse();
  const shown = history ? completed : scheduled;
  const earned = completed.reduce((sum, l) => sum + l.price * 0.9, 0);
  const pupils = [...new Map(lessons.map((l) => [l.student, l.name])).values()];
  const feedback = reviews.filter((r) => r.teacher === user.id);
  const intro = teaching
    ? me
      ? "Gerencie seus horários e acompanhe seus alunos."
      : "Publique seu perfil para começar a receber agendamentos."
    : "Acompanhe suas aulas e encontre professores para o próximo encontro.";
  return (
    <main className="wrap dashboard">
      <section className={"dash-hero " + (teaching ? "tutor" : "pupil")}>
        <div className="dash-title">
          {teaching ? <NotebookPen size={17} /> : <GraduationCap size={20} />}
          <span>{teaching ? "Painel do professor" : "Painel do aluno"}</span>
        </div>
        <h1>Olá, {user.name.trim().split(/\s+/)[0]}!</h1>
        <p>{intro}</p>
        {teaching ? (
          <button className="btn" onClick={edit}>
            <PencilLine size={17} />
            {me ? "Editar perfil e horários" : "Criar meu perfil"}
          </button>
        ) : (
          <a href="/" className="btn">
            <Search size={17} />
            Encontrar professores
          </a>
        )}
      </section>
      <div className="dash-stats">
        <div>
          <span>
            <CalendarDays />
          </span>
          <div>
            <p>Aulas agendadas</p>
            <strong>{scheduled.length}</strong>
          </div>
        </div>
        <div>
          <span>
            <CalendarCheck />
          </span>
          <div>
            <p>Aulas concluídas</p>
            <strong>{completed.length}</strong>
          </div>
        </div>
        {teaching ? (
          <div>
            <span>
              <Wallet />
            </span>
            <div>
              <p>Repasse simulado</p>
              <strong>{reais(earned)}</strong>
            </div>
          </div>
        ) : (
          <div>
            <span>
              <Heart />
            </span>
            <div>
              <p>Professores favoritos</p>
              <strong>{saved.length}</strong>
            </div>
          </div>
        )}
      </div>
      <div className="dash-grid">
        <div>
          <section className="dash-box agenda" id="agenda">
            <div className="box-top">
              <h2>{teaching ? "Minha agenda" : "Minhas aulas"}</h2>
              <small>Horário de Brasília</small>
            </div>
            <div className="dash-tabs">
              <button aria-pressed={!history} onClick={() => setHistory(false)}>
                Agendadas
              </button>
              <button aria-pressed={history} onClick={() => setHistory(true)}>
                Concluídas
              </button>
            </div>
            {!shown.length ? (
              <div className="agenda-empty">
                <CalendarDays size={34} />
                <h3>
                  {history ? "Nenhuma aula concluída" : "Nenhuma aula agendada"}
                </h3>
                <p>
                  {history
                    ? teaching
                      ? "Confirme as aulas realizadas para consultar o histórico."
                      : "O histórico aparece após a confirmação do professor."
                    : teaching
                      ? me
                        ? "Novas reservas aparecerão aqui."
                        : "Defina seus horários ao publicar o perfil."
                      : "Escolha um professor e reserve seu primeiro horário."}
                </p>
              </div>
            ) : (
              shown.map((l) => {
                const date = new Date(l.slot.slice(0, 10) + "T12:00:00Z");
                const who = teaching
                  ? l.name
                  : teachers.find((t) => t.id === l.teacher)?.name;
                return (
                  <button
                    className="dash-row"
                    key={l.id}
                    onClick={() => showLesson(l.id)}
                  >
                    <span className="day">
                      <b>{l.slot.slice(8, 10)}</b>
                      {date
                        .toLocaleDateString("pt-BR", {
                          month: "short",
                          timeZone: "UTC",
                        })
                        .replace(".", "")}
                    </span>
                    <span className="row-copy">
                      <b>
                        {l.subject} com {who}
                      </b>
                      <small>
                        <Clock3 size={14} />
                        {l.slot.slice(11)} ·{" "}
                        {l.mode === "On-line" ? (
                          <Video size={14} />
                        ) : (
                          <MapPin size={14} />
                        )}
                        {l.mode}
                      </small>
                      {history && (
                        <small>
                          {l.stars
                            ? l.stars + " ★"
                            : teaching
                              ? "Aula concluída"
                              : "Avaliar aula"}
                        </small>
                      )}
                    </span>
                    <ChevronRight size={19} />
                  </button>
                );
              })
            )}
          </section>
          {teaching ? (
            <section className="dash-box">
              <h2>
                <Users /> Meus alunos
              </h2>
              {pupils.length ? (
                <div className="dash-tags">
                  {pupils.map((name, i) => (
                    <span key={i}>{name}</span>
                  ))}
                </div>
              ) : (
                <p>Seus alunos aparecerão aqui quando fizerem uma reserva.</p>
              )}
            </section>
          ) : (
            <section className="dash-box">
              <h2>
                <BookOpen /> Meu progresso
              </h2>
              {completed.length ? (
                Array.from(new Set(completed.map((l) => l.subject))).map(
                  (s) => {
                    const list = completed.filter((l) => l.subject === s);
                    return (
                      <div className="progress-line" key={s}>
                        <b>{s}</b>
                        <span>
                          {list.length} {list.length === 1 ? "hora" : "horas"}
                        </span>
                        {list.find((l) => l.notes)?.notes && (
                          <p>{list.find((l) => l.notes)?.notes}</p>
                        )}
                      </div>
                    );
                  },
                )
              ) : (
                <p>
                  Após cada aula concluída, veja as horas de estudo e as
                  observações do professor.
                </p>
              )}
            </section>
          )}
        </div>
        <aside>
          {teaching ? (
            <>
              <section className="dash-box">
                <h2>Meu perfil</h2>
                <div className="dash-person">
                  <span>{user.name[0]}</span>
                  <div>
                    <b>{user.name}</b>
                    <small>
                      {me ? (
                        <>
                          <CircleCheck size={14} /> Perfil publicado
                        </>
                      ) : (
                        "Perfil ainda não publicado"
                      )}
                    </small>
                  </div>
                </div>
                {me ? (
                  <>
                    <div className="dash-facts">
                      <b>
                        {me.subjects.join(", ")} · R$ {me.price}/hora
                      </b>
                      <small>
                        <MapPin size={14} />
                        {me.city}
                      </small>
                    </div>
                    <h3>Horários diários</h3>
                    <div className="dash-tags">
                      {me.hours.map((h) => (
                        <span key={h}>{h}</span>
                      ))}
                    </div>
                    <button className="link" onClick={() => choose(me)}>
                      Ver perfil público <ArrowRight size={16} />
                    </button>
                  </>
                ) : (
                  <p>
                    Informe sua disciplina, valor por hora e disponibilidade
                    para aparecer na busca.
                  </p>
                )}
              </section>
              <section className="dash-box">
                <h2>
                  <Star /> Avaliações
                </h2>
                {feedback.length ? (
                  <>
                    <p>
                      Média de <b>{me?.rating.toFixed(1).replace(".", ",")}</b>{" "}
                      em {feedback.length}{" "}
                      {feedback.length === 1 ? "avaliação" : "avaliações"}
                    </p>
                    {feedback.slice(0, 2).map((r, i) => (
                      <p key={i}>
                        ★ {r.stars} {r.comment}
                      </p>
                    ))}
                  </>
                ) : (
                  <p>Ainda sem avaliações.</p>
                )}
              </section>
            </>
          ) : (
            <>
              <section className="dash-box">
                <h2>
                  <Heart /> Meus favoritos
                </h2>
                {saved.length ? (
                  <>
                    {saved.slice(0, 3).map((t) => (
                      <button
                        className="dash-person"
                        key={t.id}
                        onClick={() => choose(t)}
                      >
                        <span>{t.name[0]}</span>
                        <div>
                          <b>{t.name}</b>
                          <small>
                            {t.subjects.join(", ")} · R$ {t.price}/hora
                          </small>
                        </div>
                        <ChevronRight size={17} />
                      </button>
                    ))}
                    <button className="link" onClick={showFavorites}>
                      Ver todos <ArrowRight size={16} />
                    </button>
                  </>
                ) : (
                  <>
                    <p>
                      Toque no coração de um perfil para salvar o professor
                      aqui.
                    </p>
                    <a href="/" className="link">
                      Explorar perfis <ArrowRight size={16} />
                    </a>
                  </>
                )}
              </section>
              {completed.length > 0 && (
                <section className="dash-box">
                  <h2>Continuar estudando</h2>
                  <p>
                    Agende uma nova aula de {completed[0].subject} com o mesmo
                    professor.
                  </p>
                  <button
                    className="link"
                    onClick={() => {
                      const t = teachers.find(
                        (t) => t.id === completed[0].teacher,
                      );
                      if (t) choose(t);
                    }}
                  >
                    Ver professor <ArrowRight size={16} />
                  </button>
                </section>
              )}
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
