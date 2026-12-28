import { z } from "zod";

export const MAX_DEVICES = 10;

// Los servicios de avisos de los navegadores. El servidor hace una peticion a la direccion que le mandan: sin esta
// lista, cualquiera con cuenta podria hacerle llamar a la red interna.
const PUSH_HOSTS = [
  /^web\.push\.apple\.com$/,
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/,
];

const endpointSchema = z
  .string()
  .max(1000)
  .refine((value) => {
    if (!URL.canParse(value)) return false;
    const { protocol, hostname, port, username } = new URL(value);
    return protocol === "https:" && !port && !username && PUSH_HOSTS.some((host) => host.test(hostname));
  }, "Servicio de avisos no admitido");

const base64url = z.string().max(200).regex(/^[A-Za-z0-9_-]+={0,2}$/);

export const deviceSchema = z.object({
  endpoint: endpointSchema,
  keys: z.object({ p256dh: base64url, auth: base64url }),
});

export const removeDeviceSchema = z.object({ endpoint: z.string().min(1).max(1000) });

export const settingsSchema = z.object({
  hour: z.number().int().min(0).max(23).optional(),
  hideAmounts: z.boolean().optional(),
});
