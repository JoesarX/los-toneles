import { toProduct } from "@/lib/products";
import { createProductSchema } from "@/lib/schemas/products";
import { validationResponse } from "@/lib/schemas/shared";
import { hasPermission } from "@/lib/permissions";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
import { NextRequest, NextResponse } from "next/server";

// FETCH ALL PRODUCTS
export const GET = async () => {
    const session = await getAuthSession();

    if (hasPermission(session?.user, "products")) {
        try {
            // prototype:
            // const #nombreVariable = await prisma.#nombreTabla.findMany({
            const products = await prisma.product.findMany({
                orderBy: [
                    {
                        isVisible: "desc",
                    },
                    {
                        catSlug: "asc",
                    },
                    {
                        title: "asc",
                    },
                ]
            });
            const response = new NextResponse(
                JSON.stringify(products.map(toProduct)),
                { status: 200 }
            );
            response.headers.set("Cache-Control", "no-store");
            return response
        } catch (err) {
            console.log(err);
            return new NextResponse(
                JSON.stringify({ message: "Algo salió mal al cargar los productos." }),
                { status: 500 }
            );
        }
    }

    return new NextResponse(
        JSON.stringify({ message: 'No tienes permiso para hacer esto.' }),
        { status: 403 }
    );
};
export const POST = async (req: NextRequest) => {
    const session = await getAuthSession();
    if (hasPermission(session?.user, "products")) {
        try {
            const parsed = createProductSchema.safeParse(await req.json());
            if (!parsed.success) {
                return validationResponse(parsed.error);
            }
            const product = await prisma.product.create({
                data: parsed.data,
            });

            
            return new NextResponse(JSON.stringify(toProduct(product)), {
                status: 201,
            });
        } catch (err) {
            console.log(err);
            return new NextResponse(
                JSON.stringify({ message: "Algo salió mal. Inténtalo de nuevo." }),
                { status: 500 }
            );
        }
    }

    return new NextResponse(
        JSON.stringify({ message: 'No tienes permiso para hacer esto.' }),
        { status: 403 }
    );
};