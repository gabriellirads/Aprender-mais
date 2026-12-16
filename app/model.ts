export const subjects = [
  "Matemática",
  "Português",
  "Inglês",
  "Física",
  "Química",
  "Biologia",
  "História",
  "Geografia",
];
export const hours = ["08:00", "10:00", "14:00", "16:00", "18:00", "20:00"];
export const modes = ["On-line", "Presencial"];
export type Teacher = {
  id: string;
  name: string;
  photo?: string;
  subjects: string[];
  bio: string;
  city: string;
  price: number;
  hours: string[];
  rating: number;
  count: number;
};
export type Lesson = {
  id: number;
  student: string;
  teacher: string;
  slot: string;
  mode: string;
  subject: string;
  price: number;
  payment: string;
  done: number;
  stars: number;
  comment: string;
  name: string;
  room: string;
  notes: string;
};
export function date(
  add = 0,
  base = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }),
) {
  const d = new Date(base + "T12:00Z");
  d.setUTCDate(d.getUTCDate() + add);
  return d.toISOString().slice(0, 10);
}
export function calendar(l: Lesson) {
  const start = new Date(l.slot.replace(" ", "T") + ":00-03:00");
  const stamp = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  return (
    "data:text/calendar;charset=utf-8," +
    encodeURIComponent(
      [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Aprende+//Aulas//PT",
        "BEGIN:VEVENT",
        "UID:" + l.room + "@aprende.example",
        "DTSTAMP:" + stamp(new Date()),
        "DTSTART:" + stamp(start),
        "DTEND:" + stamp(new Date(+start + 3600000)),
        "SUMMARY:Aprende+ - " + l.subject,
        "LOCATION:" +
          (l.mode === modes[0]
            ? "https://meet.jit.si/aprende-" + l.room
            : "Presencial"),
        "BEGIN:VALARM",
        "TRIGGER:-PT30M",
        "ACTION:DISPLAY",
        "DESCRIPTION:Aula de " + l.subject,
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      ].join("\r\n"),
    )
  );
}

export type Role = "STUDENT" | "TEACHER";
export type Viewer = { id: string; name: string; role: Role };
export const panelPath = (role: string) =>
  role === "TEACHER" ? "/painel/professor" : "/painel/aluno";
