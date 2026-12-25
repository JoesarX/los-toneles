import { hasPermission } from "@/lib/permissions";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
import { NextResponse } from "next/server";

// DELETE a comment (moderation). Requires the Comentarios permission.
export const DELETE = async (
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  const session = await getAuthSession();
  if (!hasPermission(session?.user, "feedback")) {
    return NextResponse.json(
      { message: "No tienes permiso para hacer esto." },
      { status: 403 }
    );
  }

  const { id } = await params;

  try {
    await prisma.comment.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const isNotFound =
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2025";
    if (isNotFound) {
      return NextResponse.json(
        { message: "Comentario no encontrado." },
        { status: 404 }
      );
    }
    console.log(err);
    return NextResponse.json(
      { message: "No se pudo eliminar el comentario." },
      { status: 500 }
    );
  }
};
