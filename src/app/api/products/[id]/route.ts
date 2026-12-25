import { toProduct } from "@/lib/products";
import { updateProductSchema } from "@/lib/schemas/products";
import { validationResponse } from "@/lib/schemas/shared";
import { hasPermission } from "@/lib/permissions";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
import { NextRequest, NextResponse } from "next/server";

const isNotFoundError = (err: unknown) =>
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2025";

// GET SINGLE PRODUCT (non-admins only see visible products)
export const GET = async (
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }) => {

    const { id } = await params;
    try {
        const session = await getAuthSession();
        const product = hasPermission(session?.user, "products")
            ? await prisma.product.findUnique({ where: { id } })
            : await prisma.product.findFirst({
                where: { id, isVisible: true },
            });

        if (!product) {
            return new NextResponse(
                JSON.stringify({ message: "Producto no encontrado." }),
                { status: 404 }
            );
        }

        const response = new NextResponse(
            JSON.stringify(toProduct(product)),
            { status: 200 }
        );
        response.headers.set("Cache-Control", "no-store");
        return response
    } catch (err) {
        console.log(err);
        return new NextResponse(
            JSON.stringify({ message: "Algo salió mal. Inténtalo de nuevo." }),
            { status: 500 }
        );
    }
};

// PUT/UPDATE SINGLE PRODUCT
export const PUT = async (
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) => {
    const { id } = await params;
    const session = await getAuthSession();

    if (hasPermission(session?.user, "products")) {
        try {
            const parsed = updateProductSchema.safeParse(await req.json());
            if (!parsed.success) {
                return validationResponse(parsed.error);
            }
            const updatedProduct = await prisma.product.update({
                where: { id },
                data: parsed.data,
            });

            return new NextResponse(
                JSON.stringify(toProduct(updatedProduct)),
                { status: 200 }
            );
        } catch (err) {
            if (isNotFoundError(err)) {
                return new NextResponse(
                    JSON.stringify({ message: "Producto no encontrado." }),
                    { status: 404 }
                );
            }
            console.error(err);
            return new NextResponse(
                JSON.stringify({ message: 'Algo salió mal. Inténtalo de nuevo.' }),
                { status: 500 }
            );
        }
    }

    return new NextResponse(
        JSON.stringify({ message: 'No tienes permiso para hacer esto.' }),
        { status: 403 }
    );
};



// DELETE SINGLE PRODUCT
export const DELETE = async (
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) => {
    const { id } = await params;
    const session = await getAuthSession();

    if (hasPermission(session?.user, "products")) {
        try {
            await prisma.product.delete({
                where: {
                    id: id,
                },
            });

            return new NextResponse(JSON.stringify("Product has been deleted!"), {
                status: 200,
            });
        } catch (err) {
            if (isNotFoundError(err)) {
                return new NextResponse(
                    JSON.stringify({ message: "Producto no encontrado." }),
                    { status: 404 }
                );
            }
            console.log(err);
            return new NextResponse(
                JSON.stringify({ message: "Algo salió mal. Inténtalo de nuevo." }),
                { status: 500 }
            );
        }
    }
    return new NextResponse(JSON.stringify({ message: "No tienes permiso para hacer esto." }), {
        status: 403,
    });
};