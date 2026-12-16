import { db, auth } from "../../auth";
import { hours, subjects, modes, date } from "../../model";
import { Prisma } from "@prisma/client";
const fail = (error = "Confira os dados informados.") =>
  Response.json({ error }, { status: 400 });
async function account(r: Request) {
  return (await auth.api.getSession({ headers: r.headers }))?.user;
}
function participant(id: string, role: string) {
  return role === "TEACHER" ? { teacher: id } : { student: id };
}
const permissions = {
  STUDENT: ["book", "review", "favorite", "cancel", "message"],
  TEACHER: ["teach", "done", "cancel", "message"],
} as const;
export async function GET(r: Request) {
  const user = await account(r),
    id = user?.id || "";
  const [teachers, messages, reviews, busy, favorites, lessons] =
    await Promise.all([
      db.teacher.findMany({ orderBy: { id: "asc" } }),
      db.message.findMany({
        where: { lesson: participant(id, user?.role) },
        orderBy: { id: "asc" },
      }),
      db.lesson.findMany({
        where: { stars: { gt: 0 } },
        select: { teacher: true, stars: true, comment: true },
      }),
      db.lesson.findMany({
        where: { slot: { gte: date() } },
        select: { teacher: true, slot: true },
      }),
      user?.role === "STUDENT"
        ? db.favorite.findMany({ where: { student: id } })
        : [],
      db.lesson.findMany({
        where: participant(id, user?.role),
        include: { pupil: { select: { name: true } } },
        orderBy: { slot: "asc" },
      }),
    ]);
  return Response.json({
    user: user && { name: user.name, id, role: user.role },
    teachers,
    messages,
    reviews,
    busy,
    favorites: favorites.map((f) => f.teacher),
    lessons: lessons.map(({ pupil, ...lesson }) => ({
      ...lesson,
      name: pupil.name,
    })),
  });
}
export async function POST(r: Request) {
  if (!r.headers.get("content-type")?.startsWith("application/json"))
    return fail();
  const u = await account(r);
  if (!u) return fail("Entre novamente para continuar.");
  const b = await r.json().catch(() => null),
    id = u.id;
  if (
    !b ||
    (["message", "done", "review", "cancel"].includes(b.action) &&
      !Number.isInteger(b.id))
  )
    return fail();
  const allowed: readonly string[] =
    u.role === "TEACHER"
      ? permissions.TEACHER
      : u.role === "STUDENT"
        ? permissions.STUDENT
        : [];
  if (!allowed.includes(b.action)) {
    return Response.json(
      { error: "Ação indisponível para este tipo de conta." },
      { status: 403 },
    );
  }
  const t =
    typeof b.teacher === "string"
      ? await db.teacher.findUnique({ where: { id: b.teacher } })
      : null;
  const str = (x: unknown) =>
    typeof x === "string" ? x.trim().slice(0, 500) : "";
  const now = new Date().toLocaleString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });
  if (b.action === "message") {
    const lesson = await db.lesson.findFirst({
      where: { id: b.id, ...participant(id, u.role), done: 0 },
    });
    if (!lesson || !str(b.body)) return fail();
    await db.message.create({
      data: { room: lesson.room, sender: id, body: str(b.body) },
    });
  } else if (b.action === "teach") {
    if (
      !subjects.includes(b.subject) ||
      !str(b.bio) ||
      !str(b.city) ||
      !Number.isInteger(b.price) ||
      b.price < 1 ||
      b.price > 999 ||
      !Array.isArray(b.hours) ||
      !hours.some((h) => b.hours.includes(h))
    )
      return fail();

    const profile = {
      name: u.name,
      city: str(b.city),
      bio: str(b.bio),
      subjects: [b.subject],
      hours: hours.filter((h) => b.hours.includes(h)),
      price: b.price,
    };
    await db.teacher.upsert({
      where: { id },
      create: { id, ...profile },
      update: profile,
    });
  } else if (b.action === "favorite" && t) {
    const key = { student: id, teacher: t.id };
    if (b.add)
      await db.favorite.upsert({
        where: { student_teacher: key },
        create: key,
        update: {},
      });
    else await db.favorite.deleteMany({ where: key });
  } else if (b.action === "book" && t && t.id !== id) {
    if (
      !modes.includes(b.mode) ||
      !t.subjects.includes(b.subject) ||
      !t.hours.includes(b.hour) ||
      !["Pix", "Crédito", "Débito"].includes(b.payment) ||
      typeof b.day !== "string" ||
      !/^\d{4}-\d\d-\d\d$/.test(b.day) ||
      b.day <= date() ||
      b.day > date(90) ||
      Number.isNaN(Date.parse(b.day)) ||
      date(0, b.day) !== b.day ||
      ![1, 4].includes(b.qty) ||
      t.price !== b.price
    )
      return fail();

    try {
      await db.lesson.createMany({
        data: Array.from({ length: b.qty }, (_, i) => ({
          student: id,
          teacher: t.id,
          slot: date(i * 7, b.day) + " " + b.hour,
          mode: b.mode,
          subject: b.subject,
          price: t.price,
          payment: b.payment,
        })),
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2002"
      )
        return fail(
          "Horário indisponível. Escolha outro horário para a aula ou pacote.",
        );
      throw e;
    }
  } else if (b.action === "done") {
    if (
      !(
        await db.lesson.updateMany({
          where: { id: b.id, teacher: id, slot: { lte: now } },
          data: { done: 1, notes: str(b.notes) },
        })
      ).count
    )
      return fail("Confirme após a aula.");
  } else if (b.action === "review" && [1, 2, 3, 4, 5].includes(b.stars)) {
    if (
      !(
        await db.lesson.updateMany({
          where: { id: b.id, student: id, done: 1 },
          data: { stars: b.stars, comment: str(b.comment) },
        })
      ).count
    )
      return fail();
  } else if (b.action === "cancel") {
    if (
      !(
        await db.lesson.deleteMany({
          where: {
            id: b.id,
            ...participant(id, u.role),
            done: 0,
            slot: { gt: now },
          },
        })
      ).count
    )
      return fail("Só é possível cancelar aulas futuras.");
  } else return fail();
  return Response.json({ ok: true });
}
