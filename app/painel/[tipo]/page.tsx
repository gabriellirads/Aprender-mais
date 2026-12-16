import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "../../auth";
import { panelPath } from "../../model";
import Portal from "../../portal";

export default async function PanelPage({
  params,
}: {
  params: Promise<{ tipo: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/");
  const { id, name, role } = session.user;
  if (role !== "STUDENT" && role !== "TEACHER") redirect("/");
  if (panelPath(role) !== "/painel/" + (await params).tipo)
    redirect(panelPath(role));
  return <Portal viewer={{ id, name, role }} />;
}
