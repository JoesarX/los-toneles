import { createCommentSchema } from "@/lib/schemas/comments";
import { validationResponse } from "@/lib/schemas/shared";
import { hasPermission } from "@/lib/permissions";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
import { NextRequest, NextResponse } from "next/server";

// FETCH COMMENTS (admins: all; everyone else: only their own)
export const GET = async () => {
    const session = await getAuthSession();

    if (!session) {
        return new NextResponse(
            JSON.stringify({ message: "Tu sesión expiró. Vuelve a iniciar sesión." }),
            { status: 401 }
        );
    }

    try {
        const comment = await prisma.comment.findMany({
            where: hasPermission(session.user, "feedback")
                ? undefined
                : { userEmail: session.user.email ?? "__none__" },
            orderBy: { createdAt: "desc" },
        });
        const response = new NextResponse(JSON.stringify(comment), { status: 200 });
        response.headers.set("Cache-Control", "no-store");
        return response;
    } catch (err) {
        console.log(err);
        return new NextResponse(
            JSON.stringify({ message: "Algo salió mal. Inténtalo de nuevo." }),
            { status: 500 }
        );
    }
};

// CREATE COMMENT (userEmail always comes from the session, never the body)
export const POST = async (req: NextRequest) => {
    const session = await getAuthSession();

    if (!session) {
        return new NextResponse(
            JSON.stringify({ message: "Tu sesión expiró. Vuelve a iniciar sesión." }),
            { status: 401 }
        );
    }

    if (session.user.isBlocked) {
        return new NextResponse(
            JSON.stringify({ message: "Tu cuenta está bloqueada y no puede hacer pedidos ni comentarios." }),
            { status: 403 }
        );
    }

    const userEmail = session.user.email;
    if (!userEmail) {
        return new NextResponse(
            JSON.stringify({ message: "Falta el correo de tu cuenta." }),
            { status: 400 }
        );
    }

    try {
        const parsed = createCommentSchema.safeParse(await req.json());
        if (!parsed.success) {
            return validationResponse(parsed.error);
        }

        const comment = await prisma.comment.create({
            data: { ...parsed.data, userEmail },
        });
        return new NextResponse(JSON.stringify(comment), { status: 201 });
    } catch (err) {
        console.log(err);
        return new NextResponse(
            JSON.stringify({ message: "Algo salió mal. Inténtalo de nuevo." }),
            { status: 500 }
        );
    }
};
