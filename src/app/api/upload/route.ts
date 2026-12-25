import { hasPermission } from "@/lib/permissions";
import { getAuthSession } from "@/utils/auth";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

const detectImageType = async (file: File): Promise<string | null> => {
  const header = new Uint8Array(
    await file.slice(0, 12).arrayBuffer()
  );
  const ascii = (from: number, to: number) =>
    String.fromCharCode(...header.slice(from, to));

  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    header[0] === 0x89 &&
    ascii(1, 4) === "PNG" &&
    header[4] === 0x0d
  ) {
    return "image/png";
  }
  if (ascii(0, 4) === "GIF8") {
    return "image/gif";
  }
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
};

export const POST = async (req: NextRequest) => {
  const session = await getAuthSession();

  if (!hasPermission(session?.user, "products")) {
    return NextResponse.json(
      { message: "No tienes permiso para hacer esto." },
      { status: 403 }
    );
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { message: "Falta configurar BLOB_READ_WRITE_TOKEN en el entorno." },
      { status: 500 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "No se recibió ninguna imagen." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { message: "Usa una imagen JPG, PNG, WEBP o GIF." },
        { status: 400 }
      );
    }

    // Don't trust the client-supplied MIME type: sniff magic bytes and
    // require them to match the claimed type.
    const detectedType = await detectImageType(file);
    if (!detectedType || detectedType !== file.type) {
      return NextResponse.json(
        { message: "El contenido del archivo no es una imagen válida." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { message: "La imagen no puede superar los 4 MB." },
        { status: 400 }
      );
    }

    const safeName = file.name
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/-+/g, "-")
      .toLowerCase();

    const blob = await put(`products/${Date.now()}-${safeName}`, file, {
      access: "public",
      addRandomSuffix: true,
      contentType: detectedType,
    });

    return NextResponse.json({ url: blob.url }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "No se pudo subir la imagen." },
      { status: 500 }
    );
  }
};
